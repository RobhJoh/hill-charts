# hill-charts

A tool for drawing and tracking hill charts: a simple way to show how far along each piece of work in a project really is.

> **Status:** v1. The app is called **Apogee** and runs on Cloudflare ([ADR 0004](docs/adr/0004-cloudflare-workers-and-one-durable-object.md)).

## What is a hill chart?

A hill chart, popularized by Basecamp's [Shape Up](https://basecamp.com/shapeup/3.4-chapter-13), places each piece of work on a hill:

- **Uphill (left side): figuring it out.** There are still unknowns, open questions and decisions to make.
- **Downhill (right side): making it happen.** The approach is clear, and what's left is execution.

Unlike a percentage or a task count, the position shows *uncertainty*. Something stuck near the top of the hill for a long time is a signal worth talking about.

## Goals

- Place work items (scopes) on a hill and move them as work progresses.
- Keep a history of positions so you can see how each item moved over time.
- Make it easy to share a project's current hill with the team.

## Running it

Needs Node 22.13 or newer (`.nvmrc`). Locally everything runs as one Node process; data is stored as JSON files. The only external service is Notion, which owns the Funktionsområden and Projekt ([ADR 0003](docs/adr/0003-notion-owns-structure.md), [Notion sync](docs/notion-sync.md)); without Notion settings the app reads `dev/notion.json`, a local file shaped like the Notion databases, instead.

```sh
npm install
npm run dev        # API server + Vite with hot reload: http://localhost:5173
npm test           # core, storage contract and HTTP tests (Vitest)
npm run typecheck  # tsc (incl. a Node-free check of the core) + svelte-check
npm run build      # SPA to dist/web, server to dist/node
npm start          # the built app: http://127.0.0.1:3000
npm run dev:cf     # the built app in Cloudflare's local runtime: http://localhost:8787
```

Settings for `npm start` (and the API server in `npm run dev`): `PORT` (default 3000; dev uses `API_PORT`, default 3001), `HOST` (default `127.0.0.1`), `APOGEE_DATA_DIR` (default `./data`).

Notion: `NOTION_TOKEN` (the integration's secret token), `NOTION_PROJEKT_DATA_SOURCE_ID` and `NOTION_FUNKTIONSOMRADEN_DATA_SOURCE_ID`. Set all three or none; with only some set, the server refuses to start. With none, `APOGEE_NOTION_FILE` names the local stand-in file (default `dev/notion.json`).

### Deploying to Cloudflare

Production is a Worker with one Durable Object on the Workers Free plan ([ADR 0004](docs/adr/0004-cloudflare-workers-and-one-durable-object.md)). Once per account:

```sh
npx wrangler login
npx wrangler secret put NOTION_TOKEN
```

The two Notion data source ids are not secret and sit as `vars` in `wrangler.jsonc`. Then `npm run deploy` builds the SPA and deploys. Without `NOTION_TOKEN` the Worker answers every request with an error. Set `APOGEE_PUBLIC_URL` as a var in `wrangler.jsonc` once there is a custom domain. Logs: `npx wrangler tail`.

Backups: Cloudflare's point-in-time recovery covers the last 30 days. For a copy of your own, fetch `/api/export` and write it out as a data directory that `npm start` can run on:

```sh
curl -fsS https://<host>/api/export -o apogee-export.json
node scripts/importera-export.mjs apogee-export.json data-backup
```

### Layout

See [ADR 0001](docs/adr/0001-json-files-behind-a-storage-interface.md) for why.

- `src/core`: the domain. Plain TypeScript, web standards only; clock and ids are injected. `createApogee({ storage, now, newId })` returns its commands and queries. It reaches storage only through the `Storage` interface in `src/core/storage.ts`.
- `src/storage`: `Storage` adapters: in-memory (tests, dev), JSON files (crash-safe writes) and SQLite (the Durable Object). The last two share the format versions in `format.ts`. `storage.contract.ts` is the suite every adapter passes, and `export.ts` exports any of them as a data directory.
- `src/notion`: `NotionKälla` adapters: Notion's data-source query API, JSON text shaped like the databases (`dev/notion.json` on Node, a var in `wrangler dev`), and in-memory (tests).
- `src/server`: the HTTP handling in web standards (`hantera.ts`: JSON API under `/api`, the SPA for every other path, writes serialized, required headers on every response, [ADR 0002](docs/adr/0002-public-root-no-secret-prefix.md)) and the Node process around it (`http.ts`, `main.ts`).
- `src/cloudflare`: the Worker and its Durable Object (`wrangler.jsonc`).
- `src/web`: the Svelte 5 + Vite SPA with a small client router. Swedish UI, Stjärnatlas theme.

## Contributing

Issues are tracked in [GitHub Issues](https://github.com/RobhJoh/hill-charts/issues).
