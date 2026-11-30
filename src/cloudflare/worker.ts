// Apogee on Cloudflare (ADR 0004): a Worker in front of one Durable Object,
// which holds all data in its SQLite storage and runs the same core and HTTP
// handling as the Node server. Static files are Workers Static Assets; only
// the API and the page routes reach the Worker (`run_worker_first` in
// wrangler.jsonc), and from there the one object.
//
// Settings (wrangler.jsonc `vars`, secrets with `wrangler secret put`):
//   NOTION_TOKEN      required, the integration's secret token (a secret)
//   NOTION_PROJEKT_DATA_SOURCE_ID, NOTION_FUNKTIONSOMRADEN_DATA_SOURCE_ID
//                     required, the two data sources (vars in wrangler.jsonc)
//   APOGEE_PUBLIC_URL public origin for link previews (default: the request's)
//   APOGEE_NOTION_JSON  instead of Notion, for local `wrangler dev` only: JSON text
//                     shaped like dev/notion.json (scripts/dev-cf.mjs passes that file)
import { DurableObject } from "cloudflare:workers";
import { createApogee, DomainError, randomId, type Apogee } from "../core/index.js";
import { createNotionApi } from "../notion/api.js";
import { createTextNotion } from "../notion/text.js";
import { createHandler, createWriteQueue, SECURITY_HEADERS, type Webbfiler } from "../server/hantera.js";
import { exportera } from "../storage/export.js";
import { createSqliteStorage } from "../storage/sqlite.js";

export type Env = {
  APOGEE: DurableObjectNamespace<ApogeeObjekt>;
  ASSETS: Fetcher;
  NOTION_TOKEN?: string;
  NOTION_PROJEKT_DATA_SOURCE_ID?: string;
  NOTION_FUNKTIONSOMRADEN_DATA_SOURCE_ID?: string;
  APOGEE_PUBLIC_URL?: string;
  APOGEE_NOTION_JSON?: string;
};

/** How often the structure is fetched from Notion, as on the Node server. */
const SYNK_VAR_MS = 5 * 60_000;

const LIVE_PATH = /^\/api\/projekt\/([^/]+)\/live$/;

export default {
  async fetch(request, env) {
    // All of Apogee is one object: writes are serialized in it (ADR 0001).
    return env.APOGEE.get(env.APOGEE.idFromName("apogee")).fetch(request);
  },
} satisfies ExportedHandler<Env>;

export class ApogeeObjekt extends DurableObject<Env> {
  private readonly apogee: Apogee;
  private readonly handle: (request: Request) => Promise<Response>;

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    const storage = createSqliteStorage(ctx.storage.sql);
    const skrivkö = createWriteQueue();
    this.apogee = createApogee({ storage, notion: notionKälla(env), skrivkö, now: () => new Date(), newId: randomId });
    this.handle = createHandler({
      apogee: this.apogee,
      webbfiler: assetsWebbfiler(env.ASSETS),
      skrivkö,
      exportera: () => exportera(storage),
      ...(env.APOGEE_PUBLIC_URL ? { publicUrl: env.APOGEE_PUBLIC_URL } : {}),
    });
    // Live sync (#36): every Uppdatering goes to the sockets following its Projekt.
    this.apogee.påUppdatering((projektId, uppdatering) => {
      const data = JSON.stringify({ typ: "uppdatering", projektId, uppdatering });
      for (const ws of ctx.getWebSockets(projektId)) {
        try {
          ws.send(data);
        } catch {
          // A socket closing right now; its client reconnects and re-fetches.
        }
      }
    });
    // The client's heartbeat is answered without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
    // The Notion sync runs on an alarm, which keeps itself going (see alarm()).
    void ctx.blockConcurrencyWhile(async () => {
      if ((await ctx.storage.getAlarm()) === null) await ctx.storage.setAlarm(Date.now());
    });
  }

  override async fetch(request: Request): Promise<Response> {
    const träff = LIVE_PATH.exec(new URL(request.url).pathname);
    if (träff && request.headers.get("Upgrade")?.toLowerCase() === "websocket") return this.live(träff[1]!);
    return this.handle(request);
  }

  /** Subscribes a WebSocket to one Projekt; it hibernates with the object in between. */
  private async live(segment: string): Promise<Response> {
    let projektId: string;
    try {
      projektId = decodeURIComponent(segment);
      await this.apogee.getProjekt(projektId);
    } catch (error) {
      const status = error instanceof DomainError && error.code === "finns-inte" ? 404 : 400;
      return new Response(null, { status, headers: SECURITY_HEADERS });
    }
    const { 0: klient, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server, [projektId]);
    return new Response(null, { status: 101, webSocket: klient });
  }

  override async webSocketMessage() {
    // One-way: writes are plain HTTP, and "ping" is answered by the auto-response.
  }

  override async webSocketClose(ws: WebSocket, code: number) {
    try {
      ws.close(code === 1005 || code === 1006 ? 1000 : code);
    } catch {
      // Already closed.
    }
  }

  /** Hämta från Notion every SYNK_VAR_MS. A failed fetch changes nothing and is tried again next time. */
  override async alarm() {
    try {
      await this.apogee.synkaFrånNotion();
    } catch (error) {
      console.error("Kunde inte hämta från Notion:", error);
    } finally {
      await this.ctx.storage.setAlarm(Date.now() + SYNK_VAR_MS);
    }
  }
}

/** Notion is required in production, as on the Node server; there is no local file here. */
function notionKälla(env: Env) {
  const { NOTION_TOKEN: token, NOTION_PROJEKT_DATA_SOURCE_ID: projektKälla } = env;
  const funktionsområdenKälla = env.NOTION_FUNKTIONSOMRADEN_DATA_SOURCE_ID;
  if (token && projektKälla && funktionsområdenKälla) return createNotionApi({ token, projektKälla, funktionsområdenKälla });
  const text = env.APOGEE_NOTION_JSON;
  if (text !== undefined) return createTextNotion(async () => text, "APOGEE_NOTION_JSON");
  throw new Error(
    "Notion är inte inställt: sätt NOTION_TOKEN (wrangler secret put) och de två data source-id:na (vars i wrangler.jsonc)",
  );
}

/** The built SPA in Workers Static Assets. */
function assetsWebbfiler(assets: Fetcher): Webbfiler {
  const hämta = (path: string) => assets.fetch(new Request(new URL(path, "https://assets.local")));
  return {
    async index() {
      const svar = await hämta("/");
      if (!svar.ok) throw new Error(`index.html saknas i assets (${svar.status})`);
      return svar.text();
    },
    async fil(path) {
      // Only reached for paths the Worker runs first for; assets serve the rest themselves.
      const svar = await hämta(path);
      if (!svar.ok || svar.headers.get("Content-Type")?.startsWith("text/html")) return undefined;
      return { body: new Uint8Array(await svar.arrayBuffer()), type: svar.headers.get("Content-Type") ?? "application/octet-stream" };
    },
  };
}
