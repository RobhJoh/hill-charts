// The HTTP handling of Apogee in web standards only (Request → Response), so
// the same code runs in the Node server (src/server/http.ts) and on
// Cloudflare (src/cloudflare). It knows nothing about files or sockets: the
// built SPA is reached through `Webbfiler`.
import { DomainError, type Apogee, type GenomgångPlats, type Mål, type Skrivkö } from "../core/index.js";
import { medHuvud, sidaFrånPath, slåUpp } from "./sidor.js";

/**
 * Every response carries these (ADR 0002): stay out of search engines, leak no
 * referrer, and allow Notion to frame the site. Never send X-Frame-Options.
 */
export const SECURITY_HEADERS: Record<string, string> = {
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "frame-ancestors 'self' https://www.notion.so https://*.notion.so https://*.notion.site https://*.notion.com https://embed.notion.co",
};

export const MAX_BODY_BYTES = 64 * 1024;

const ROBOTS_TXT = "User-agent: *\nAllow: /\n";

const HTML = "text/html; charset=utf-8";

/** The built SPA, wherever it lives (a directory, Cloudflare's assets). */
export type Webbfiler = {
  /** The SPA's index.html. */
  index(): Promise<string>;
  /** A static file by URL path; undefined when there is none (the SPA's index is served instead). */
  fil(path: string): Promise<{ body: Uint8Array<ArrayBuffer>; type: string } | undefined>;
};

export type HandlerOptions = {
  apogee: Apogee;
  webbfiler: Webbfiler;
  /**
   * The public origin, e.g. "https://apogeechart.com", for absolute URLs in
   * Open Graph tags. Without it the request URL's origin is used.
   */
  publicUrl?: string;
  /**
   * The write queue, shared with the core's Notion sync (`skrivkö` in
   * ApogeeDeps) so its writes run in turn with these. Default: a queue of its own.
   */
  skrivkö?: Skrivkö;
  /** All data for a backup (`GET /api/export`); see src/storage/export.ts. Without it, no export. */
  exportera?: () => Promise<unknown>;
};

class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly fel: string,
    message: string,
  ) {
    super(message);
  }
}

type Reply = { status: number; body?: unknown };

export function createHandler({ apogee, webbfiler, publicUrl, skrivkö, exportera }: HandlerOptions) {
  const serialize = skrivkö ?? createWriteQueue();

  /** Hämta från Notion nu: a failed fetch is a 502 and changes nothing. */
  async function synkaNu() {
    try {
      return await apogee.synkaFrånNotion();
    } catch (error) {
      if (error instanceof DomainError) throw error;
      console.error(error);
      throw new HttpError(502, "notion", "Kunde inte hämta från Notion");
    }
  }

  async function api(method: string, path: string, req: Request): Promise<Reply> {
    const parts = path.split("/").filter(Boolean).map(decodeURIComponent); // ["api", ...]
    const [, resource, id, sub, subId, ...rest] = parts;
    if (rest.length > 0) throw notFound();

    const vem = signaturFrån(req);

    // A backup of everything. Nothing more than the API already shows (ADR 0002).
    if (resource === "export" && id === undefined && method === "GET" && exportera) {
      return { status: 200, body: await serialize(exportera) };
    }

    if (resource === "notion" && id === "synk" && sub === undefined) {
      if (method === "GET") return { status: 200, body: await apogee.synkStatus() };
      // Not through `serialize`: the sync queues its own writes, and fetching
      // from Notion must not hold up other writes.
      if (method === "POST") return { status: 200, body: await synkaNu() };
    }
    if (ägsAvNotion(method, resource, id, sub, subId)) {
      throw new HttpError(405, "notion", "Namn, Funktionsområde och datum ändras i Notion");
    }
    if (id !== undefined && sub !== undefined && TIDSPLAN_DELAR.has(sub)) {
      if (resource === "projekt") return tidsplanDel(method, { projekt: id }, sub, subId, req, vem);
      if (resource === "funktionsomraden") return tidsplanDel(method, { funktionsområde: id }, sub, subId, req, vem);
    }
    // Borttagen follows Notion (#76): nothing is taken away or restored by hand.
    if ((resource === "projekt" || resource === "funktionsomraden") && sub === "borttagen" && subId === undefined) {
      throw new HttpError(405, "notion", "Tas bort och kommer tillbaka i Notion");
    }
    // The Genomgång at a place (read-only); null for a Borttaget one.
    const plats = genomgångsPlats(resource, id, sub, subId);
    if (method === "GET" && plats) return { status: 200, body: await apogee.genomgång(plats) };
    if (resource === "projekt" && id !== undefined && sub !== undefined) {
      return projektDel(method, id, sub, subId, req, vem);
    }
    if (resource === "personer" && id !== undefined) return personDel(method, id, sub, subId, req, vem);
    if (sub !== undefined) throw notFound();

    // Radera a Borttagen Projekt or Funktionsområde: { namn } typed to confirm.
    if ((resource === "projekt" || resource === "funktionsomraden") && id !== undefined && method === "DELETE") {
      const namn = text((await readJson(req)).namn);
      await serialize(() =>
        resource === "projekt" ? apogee.raderaProjekt(id, namn, vem) : apogee.raderaFunktionsområde(id, namn, vem),
      );
      return { status: 204 };
    }
    if (method === "GET" && resource === "borttagna" && id === undefined) {
      return { status: 200, body: await apogee.borttagnaFunktionsområden() };
    }

    if (resource === "personer" && id === undefined) {
      if (method === "GET") return { status: 200, body: await apogee.listPersoner() };
      if (method === "POST") {
        const body = await readJson(req);
        const person = await serialize(() => apogee.createPerson(text(body.namn), vem));
        return { status: 201, body: person };
      }
    }
    if (method === "GET" && resource === "oversikt" && id === undefined) {
      return { status: 200, body: await apogee.overview() };
    }
    if (resource === "installningar" && id === "stilla") {
      if (method === "GET") return { status: 200, body: await apogee.stillaGräns() };
      if (method === "PUT") {
        const dagar = number((await readJson(req)).dagar);
        return { status: 200, body: await serialize(() => apogee.ändraStillaGräns(dagar, vem)) };
      }
    }
    if (method === "GET" && resource === "utan-funktionsomrade" && id === undefined) {
      return { status: 200, body: await apogee.utanFunktionsområde() };
    }
    if (resource === "funktionsomraden") {
      if (method === "GET" && id !== undefined) {
        return { status: 200, body: await apogee.getFunktionsområde(id) };
      }
    }
    if (resource === "projekt") {
      if (method === "GET" && id !== undefined) {
        return { status: 200, body: await apogee.getProjekt(id) };
      }
    }
    throw notFound();
  }

  /**
   * Managing Personer:
   *   GET    /api/personer/historik               the Personer-historik, oldest first
   *   GET    /api/personer/oversikt               the Personer index → PersonRad[]
   *   GET    /api/personer/:id/stjarnkarta        → StjärnkartaVy (404 when inaktiv)
   *   PATCH  /api/personer/:id                    { namn } → 200 Person
   *   DELETE /api/personer/:id                    { nyÄgare } → 200 { uppdateringar } (handover; inaktiv)
   *   POST   /api/personer/:id/ateraktivera       → 200 Person
   */
  async function personDel(
    method: string,
    id: string,
    sub: string | undefined,
    subId: string | undefined,
    req: Request,
    vem: string | null,
  ): Promise<Reply> {
    if (subId !== undefined) throw notFound();
    if (sub === undefined && id === "historik" && method === "GET") {
      return { status: 200, body: await apogee.personerHistorik() };
    }
    if (sub === undefined && id === "oversikt" && method === "GET") {
      return { status: 200, body: await apogee.personerÖversikt() };
    }
    if (sub === "stjarnkarta" && method === "GET") {
      return { status: 200, body: await apogee.stjärnkarta(id) };
    }
    if (sub === undefined && method === "PATCH") {
      const body = await readJson(req);
      return { status: 200, body: await serialize(() => apogee.renamePerson(id, text(body.namn), vem)) };
    }
    if (sub === undefined && method === "DELETE") {
      const body = await readJson(req);
      const uppdateringar = await serialize(() => apogee.removePerson(id, text(body.nyÄgare), vem));
      return { status: 200, body: { uppdateringar } };
    }
    if (sub === "ateraktivera" && method === "POST") {
      return { status: 200, body: await serialize(() => apogee.reactivatePerson(id, vem)) };
    }
    throw notFound();
  }

  /**
   * A Projekt's Hill chart:
   *   GET    /api/projekt/:id/historik            its Uppdateringar, oldest first
   *   POST   /api/projekt/:id/scopes              { namn, ägare } → 201 { id, uppdatering }
   *   PATCH  /api/projekt/:id/scopes/:scopeId     exactly one of { läge } | { namn } | { ägare }
   *                                                → 200 { uppdatering } (null if nothing changed)
   *   DELETE /api/projekt/:id/scopes/:scopeId     → 200 { uppdatering }
   */
  async function projektDel(
    method: string,
    projektId: string,
    sub: string,
    scopeId: string | undefined,
    req: Request,
    vem: string | null,
  ): Promise<Reply> {
    if (sub === "historik" && scopeId === undefined && method === "GET") {
      return { status: 200, body: await apogee.historik(projektId) };
    }
    if (HISTORIK_DELAR.has(sub)) return historikDel(method, projektId, sub, scopeId, req, vem);
    if (sub !== "scopes") throw notFound();
    if (scopeId === undefined && method === "POST") {
      const body = await readJson(req);
      const ny = await serialize(() =>
        apogee.addScope(projektId, { namn: text(body.namn), ägare: text(body.ägare) }, vem),
      );
      return { status: 201, body: ny };
    }
    if (scopeId !== undefined && method === "PATCH") {
      const body = await readJson(req);
      const ändra = {
        läge: () => apogee.moveScope(projektId, scopeId, number(body.läge), vem),
        namn: () => apogee.renameScope(projektId, scopeId, text(body.namn), vem),
        ägare: () => apogee.changeScopeÄgare(projektId, scopeId, text(body.ägare), vem),
      };
      const fält = (Object.keys(ändra) as (keyof typeof ändra)[]).filter((k) => body[k] !== undefined);
      if (fält.length !== 1) {
        throw new HttpError(400, "ogiltig", "Ändra precis ett av läge, namn och ägare");
      }
      const uppdatering = await serialize(ändra[fält[0]!]);
      return { status: 200, body: { uppdatering } };
    }
    if (scopeId !== undefined && method === "DELETE") {
      const uppdatering = await serialize(() => apogee.removeScope(projektId, scopeId, vem));
      return { status: 200, body: { uppdatering } };
    }
    throw notFound();
  }

  /**
   * A Projekt's Historik panel (#35):
   *   GET  /api/projekt/:id/historikvy             rows newest first, drags merged → HistorikRad[]
   *   GET  /api/projekt/:id/historik/:uppdatering  Visa → Förhandsvisning
   *   POST /api/projekt/:id/aterstallning          { mål } → 200 { uppdatering } (null if nothing to do)
   *   POST /api/projekt/:id/angra                  { mål } → 200 { uppdatering }; 409 krock if blocked
   */
  async function historikDel(
    method: string,
    projektId: string,
    sub: string,
    subId: string | undefined,
    req: Request,
    vem: string | null,
  ): Promise<Reply> {
    if (sub === "historikvy" && subId === undefined && method === "GET") {
      return { status: 200, body: await apogee.historikVy(projektId) };
    }
    if (sub === "historik" && subId !== undefined && method === "GET") {
      return { status: 200, body: await apogee.förhandsvisa(projektId, subId) };
    }
    if ((sub === "aterstallning" || sub === "angra") && subId === undefined && method === "POST") {
      const mål = text((await readJson(req)).mål);
      const uppdatering = await serialize(() =>
        sub === "angra" ? apogee.ångra(projektId, mål, vem) : apogee.återställHit(projektId, mål, vem),
      );
      return { status: 200, body: { uppdatering } };
    }
    throw notFound();
  }

  /**
   * Milstolpar of a Projekt (as Uppdateringar) or Funktionsområde (saved
   * without Historik; `uppdatering: null`). Dates come from Notion:
   *   POST   /api/{projekt|funktionsomraden}/:id/milstolpar             { namn, datum } → 201 { id, uppdatering }
   *   PATCH  /api/{projekt|funktionsomraden}/:id/milstolpar/:mid        { namn?, datum? } → 200 { uppdatering }
   *   DELETE /api/{projekt|funktionsomraden}/:id/milstolpar/:mid        → 200 { uppdatering }
   */
  async function tidsplanDel(
    method: string,
    mål: Mål,
    sub: string,
    subId: string | undefined,
    req: Request,
    vem: string | null,
  ): Promise<Reply> {
    if (sub !== "milstolpar") throw notFound();
    if (subId === undefined && method === "POST") {
      const body = await readJson(req);
      const ny = await serialize(() => apogee.addMilstolpe(mål, { namn: text(body.namn), datum: text(body.datum) }, vem));
      return { status: 201, body: ny };
    }
    if (subId !== undefined && method === "PATCH") {
      const body = await readJson(req);
      const ändring = {
        ...(body.namn !== undefined && { namn: text(body.namn) }),
        ...(body.datum !== undefined && { datum: text(body.datum) }),
      };
      const uppdatering = await serialize(() => apogee.changeMilstolpe(mål, subId, ändring, vem));
      return { status: 200, body: { uppdatering } };
    }
    if (subId !== undefined && method === "DELETE") {
      const uppdatering = await serialize(() => apogee.removeMilstolpe(mål, subId, vem));
      return { status: 200, body: { uppdatering } };
    }
    throw notFound();
  }

  async function webb(path: string): Promise<Response> {
    let decoded: string;
    try {
      decoded = decodeURIComponent(path);
    } catch {
      decoded = "/";
    }
    const fil = decoded.endsWith("/") ? undefined : await webbfiler.fil(decoded);
    if (fil) return new Response(fil.body, { headers: { "Content-Type": fil.type } });
    return new Response(await webbfiler.index(), { headers: { "Content-Type": HTML } });
  }

  async function svara(request: Request): Promise<Response> {
    const method = request.method;
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      if (path === "/api" || path.startsWith("/api/")) {
        const reply = await api(method, path, request);
        return json(reply.status, reply.body);
      }
      if (method !== "GET" && method !== "HEAD") throw new HttpError(405, "metod", "Metoden stöds inte");
      if (path === "/robots.txt") {
        // No Disallow (ADR 0002): crawlers may fetch pages and then obey X-Robots-Tag.
        return new Response(ROBOTS_TXT, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
      }
      const sida = sidaFrånPath(path);
      if (sida) {
        const svar = await slåUpp(apogee, sida);
        const href = svar.finns ? svar.href + (sida.embed ? "/embed" : "") : undefined;
        if (href !== undefined && href !== path) {
          return new Response(null, { status: 302, headers: { Location: href + url.search, "Cache-Control": "no-store" } });
        }
        const html = medHuvud(await webbfiler.index(), svar, publicUrl?.replace(/\/+$/, "") ?? url.origin, sida);
        return new Response(html, {
          status: svar.finns ? 200 : 404,
          headers: { "Content-Type": HTML, "Cache-Control": "no-store" },
        });
      }
      return await webb(path);
    } catch (error) {
      const { status, body } = errorReply(error);
      if (status === 500) console.error(error);
      return json(status, body);
    }
  }

  /** Answers one request; every response carries SECURITY_HEADERS, and HEAD gets no body. */
  return async function handle(request: Request): Promise<Response> {
    const svar = await svara(request);
    const headers = new Headers(svar.headers);
    for (const [name, value] of Object.entries(SECURITY_HEADERS)) headers.set(name, value);
    const body = request.method === "HEAD" ? null : svar.body;
    return new Response(body, { status: svar.status, headers });
  };
}

function errorReply(error: unknown): Reply {
  if (error instanceof HttpError) {
    return { status: error.status, body: { fel: error.fel, meddelande: error.message } };
  }
  if (error instanceof DomainError) {
    const status = DOMAIN_STATUS[error.code];
    const person = error.person ? { person: error.person } : {};
    return { status, body: { fel: error.code, meddelande: error.message, ...person } };
  }
  return { status: 500, body: { fel: "serverfel", meddelande: "Något gick fel" } };
}

function json(status: number, body: unknown): Response {
  if (body === undefined) return new Response(null, { status });
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

/** HTTP status per domain error code. */
const DOMAIN_STATUS: Record<DomainError["code"], number> = {
  "finns-inte": 404,
  ogiltig: 400,
  "finns-redan": 409,
  "finns-inaktiv": 409,
  signatur: 403,
  krock: 409,
};

/** Sub-resources of a Projekt or Funktionsområde served by `tidsplanDel`. */
const TIDSPLAN_DELAR = new Set(["milstolpar"]);

/**
 * Writes to what Notion owns (ADR 0003), always rejected: creating, renaming
 * and moving Funktionsområden and Projekt, and setting their dates.
 */
function ägsAvNotion(
  method: string,
  resource: string | undefined,
  id: string | undefined,
  sub: string | undefined,
  subId: string | undefined,
): boolean {
  if (resource !== "projekt" && resource !== "funktionsomraden") return false;
  if (subId !== undefined) return false;
  if (sub === undefined) return (method === "POST" && id === undefined) || (method === "PATCH" && id !== undefined);
  return sub === "datum" && id !== undefined && method === "PUT";
}

/**
 * The place a Genomgång path names: /api/projekt/:id/genomgang,
 * /api/funktionsomraden/:id/genomgang or /api/utan-funktionsomrade/genomgang;
 * null for any other path.
 */
function genomgångsPlats(
  resource: string | undefined,
  id: string | undefined,
  sub: string | undefined,
  subId: string | undefined,
): GenomgångPlats | null {
  if (resource === "utan-funktionsomrade") {
    // It has no id: its path is one segment shorter.
    return id === "genomgang" && sub === undefined ? { typ: "utan-funktionsområde" } : null;
  }
  if (id === undefined || sub !== "genomgang" || subId !== undefined) return null;
  if (resource === "projekt") return { typ: "projekt", id };
  if (resource === "funktionsomraden") return { typ: "funktionsområde", id };
  return null;
}

const HISTORIK_DELAR = new Set(["historik", "historikvy", "aterstallning", "angra"]);

/**
 * The Signatur of a write: the signing Person's id, sent in the
 * `Apogee-Signatur` header. The core decides whether it is valid.
 */
export const SIGNATUR_HEADER = "apogee-signatur";

function signaturFrån(req: Request): string | null {
  const value = req.headers.get(SIGNATUR_HEADER);
  return value ? value : null;
}

const notFound = () => new HttpError(404, "finns-inte", "Finns inte");

/** A required string field; anything else is a 400. */
function text(value: unknown): string {
  if (typeof value !== "string") throw new HttpError(400, "ogiltig", "Ett textfält saknas");
  return value;
}

/** A required number field; anything else is a 400. */
function number(value: unknown): number {
  if (typeof value !== "number") throw new HttpError(400, "ogiltig", "Ett talfält saknas");
  return value;
}

/** The body as a JSON object, read no further than MAX_BODY_BYTES. */
async function readJson(req: Request): Promise<Record<string, unknown>> {
  const delar: Uint8Array[] = [];
  let size = 0;
  if (req.body) {
    const reader = req.body.getReader();
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        throw new HttpError(413, "for-stor", "För stor begäran");
      }
      delar.push(value);
    }
  }
  const bytes = new Uint8Array(size);
  let at = 0;
  for (const del of delar) {
    bytes.set(del, at);
    at += del.byteLength;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new HttpError(400, "ogiltig", "Ogiltig JSON");
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new HttpError(400, "ogiltig", "Ogiltig JSON");
  }
  return parsed as Record<string, unknown>;
}

/**
 * Runs write commands one at a time, in arrival order (ADR 0001: one process
 * serializes all writes). A failed command does not block the ones after it.
 */
export function createWriteQueue(): Skrivkö {
  let tail: Promise<unknown> = Promise.resolve();
  return function serialize<T>(command: () => Promise<T>): Promise<T> {
    const run = tail.then(command, command);
    tail = run.catch(() => undefined);
    return run;
  };
}
