import { readFile, stat } from "node:fs/promises";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join, normalize, sep } from "node:path";
import { Readable } from "node:stream";
import type { Apogee, Skrivkö } from "../core/index.js";
import { createHandler, SECURITY_HEADERS, type Webbfiler } from "./hantera.js";
import { attachLive } from "./live.js";

// The Node side of the HTTP handling: a node:http server around the
// web-standard handler in hantera.ts, the SPA read from a directory, and live
// sync over the `ws` package.
export { createWriteQueue, SECURITY_HEADERS, SIGNATUR_HEADER } from "./hantera.js";

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
};

export type ServerOptions = {
  apogee: Apogee;
  /** Directory holding the built SPA (index.html and assets). */
  webDir: string;
  port: number;
  host?: string;
  /**
   * The public origin, e.g. "https://apogeechart.com", for absolute URLs in
   * Open Graph tags. Without it the request's Host (and X-Forwarded-Proto) is used.
   */
  publicUrl?: string;
  /** The write queue shared with the core's Notion sync; see HandlerOptions. */
  skrivkö?: Skrivkö;
  /** All data for `GET /api/export`; see HandlerOptions. */
  exportera?: () => Promise<unknown>;
};

export type RunningServer = {
  address: AddressInfo;
  close(): Promise<void>;
};

/** Starts the one Apogee process: JSON API plus the SPA. */
export async function startServer(options: ServerOptions): Promise<RunningServer> {
  const handle = createHandler({
    apogee: options.apogee,
    webbfiler: katalogWebbfiler(options.webDir),
    ...(options.publicUrl !== undefined && { publicUrl: options.publicUrl }),
    ...(options.skrivkö !== undefined && { skrivkö: options.skrivkö }),
    ...(options.exportera !== undefined && { exportera: options.exportera }),
  });
  const server = createServer((req, res) => void nodeSvar(handle, req, res));
  const live = attachLive(server, options.apogee, SECURITY_HEADERS);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(options.port, options.host ?? "127.0.0.1", resolve);
  });
  let closing: Promise<void> | undefined;
  return {
    address: server.address() as AddressInfo,
    close: () => {
      live.close();
      return (closing ??= closeServer(server));
    },
  };
}

function closeServer(server: Server): Promise<void> {
  return new Promise((resolve, reject) => {
    server.close((error) => (error ? reject(error) : resolve()));
    server.closeAllConnections();
  });
}

/** Runs one node:http request through the web-standard handler. */
async function nodeSvar(handle: (request: Request) => Promise<Response>, req: IncomingMessage, res: ServerResponse) {
  try {
    const response = await handle(tillRequest(req));
    const headers: Record<string, string> = {};
    response.headers.forEach((value, name) => (headers[name] = value));
    const body = response.body ? Buffer.from(await response.arrayBuffer()) : undefined;
    if (body && headers["content-length"] === undefined) headers["content-length"] = String(body.length);
    res.writeHead(response.status, headers);
    res.end(body);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.writeHead(500, SECURITY_HEADERS);
    res.end();
  }
}

function tillRequest(req: IncomingMessage): Request {
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) {
    if (value === undefined) continue;
    for (const v of Array.isArray(value) ? value : [value]) headers.append(name, v);
  }
  const method = req.method ?? "GET";
  const harKropp = method !== "GET" && method !== "HEAD";
  return new Request(new URL(req.url ?? "/", origin(req)), {
    method,
    headers,
    ...(harKropp && { body: Readable.toWeb(req) as ReadableStream<Uint8Array>, duplex: "half" }),
  } as RequestInit);
}

/** The origin the client used, as far as the request (and a proxy) tells. */
function origin(req: IncomingMessage): string {
  const forwarded = req.headers["x-forwarded-proto"];
  const proto = typeof forwarded === "string" && forwarded.split(",")[0]!.trim() === "https" ? "https" : "http";
  return `${proto}://${req.headers.host ?? "localhost"}`;
}

/** The built SPA in a directory; a path outside it, or a directory, is no file. */
function katalogWebbfiler(webDir: string): Webbfiler {
  return {
    index: () => readFile(join(webDir, "index.html"), "utf8"),
    async fil(path) {
      const file = normalize(join(webDir, path));
      if (!file.startsWith(normalize(webDir) + sep)) return undefined;
      const info = await stat(file).catch(() => undefined);
      if (!info?.isFile()) return undefined;
      return { body: new Uint8Array(await readFile(file)), type: CONTENT_TYPES[extname(file)] ?? "application/octet-stream" };
    },
  };
}
