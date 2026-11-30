# Cloudflare Workers and one Durable Object as the host

Apogee runs on Cloudflare's Workers Free plan, in the maintainer's own account. One Durable Object holds all data in its SQLite storage and runs the same core and HTTP handling as the Node server. The Worker in front of it only passes requests on. The built SPA is served as Workers Static Assets. This is the "free and zero-ops" target that [ADR 0001](0001-json-files-behind-a-storage-interface.md) set aside until a host was chosen. The Node server stays for local development and as a fallback host.

- **One object for everything.** It plays the role of the Node process: writes are serialized in it, queries run in memory, and live sync uses its hibernating WebSockets, with one tag per Projekt. The Notion sync runs on an alarm every 5 minutes instead of a timer.
- **The same documents in SQLite.** `src/storage/sqlite.ts` stores the documents and logs that the JSON files hold, as JSON text with `formatVersion`, upgraded on read by the same code (`src/storage/format.ts`). It passes the same storage contract, tested on `node:sqlite`.
- **Web standards at the seam.** The HTTP handling (`src/server/hantera.ts`) is `Request → Response`. Node wraps it in `node:http`, and the Durable Object calls it directly. `tsconfig.core.json` keeps it, the core and the shared adapters free of Node.
- **Backups.** Cloudflare's point-in-time recovery can restore the object's storage to any time in the last 30 days. Its docs don't say outright that the Free plan has it. `GET /api/export` returns everything as the files of a data directory, which `scripts/importera-export.mjs` writes to disk for the Node server. It shows nothing the API doesn't already show ([ADR 0002](0002-public-root-no-secret-prefix.md)).
- **Address.** Apogee runs on `workers.dev` first. A custom domain needs the zone on Cloudflare DNS. Switching later breaks links and Notion embeds made before then.

## Considered options

- **Fly.io with a volume**: the code ran there unchanged, but it costs a few dollars a month and needs a card. "Free" was kept.
- **A free VM (e.g. Oracle)**: free, but OS updates, TLS and backups would be ours.
- **Workers KV or D1 instead of the object's own SQLite**: KV allows 1,000 writes a day on Free. D1 would add a network hop and a second place for data, and would give the WebSockets no home.

## Consequences

- Free-plan daily caps: 100,000 Worker requests, plus 100,000 rows written and 5 M read in Durable Objects. Over a cap, those operations fail until 00:00 UTC. That is accepted, as in the #5 decision. Static files don't count.
- A Durable Object can be restarted at any time, for example on deploys, which drops every WebSocket. The client reconnects, re-fetches, and sends a heartbeat (`ping`) that Cloudflare answers without waking the object.
- The security headers live in two places: `SECURITY_HEADERS` for responses the Worker makes, and `src/web/public/_headers` for static files. They must be kept the same.
- Wrangler needs Node 22, so the project now requires Node ≥ 22.13 (which also provides `node:sqlite` for the tests).
- Production refuses to run without the Notion settings: `NOTION_TOKEN` as a secret, and the two data source ids as `vars` in `wrangler.jsonc`. Only `wrangler dev` reads `dev/notion.json` (`APOGEE_NOTION_JSON`).
