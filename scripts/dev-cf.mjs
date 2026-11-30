// `npm run dev:cf`: the built app in Cloudflare's local runtime (wrangler dev),
// with dev/notion.json standing in for Notion as on the Node server. Data
// lives in .wrangler/state. Open http://localhost:8787.
import { spawn } from "node:child_process";
import { readFile } from "node:fs/promises";

const notion = JSON.stringify(JSON.parse(await readFile(process.env.APOGEE_NOTION_FILE ?? "dev/notion.json", "utf8")));
const child = spawn("npx", ["wrangler", "dev", "--var", `APOGEE_NOTION_JSON:${notion}`, ...process.argv.slice(2)], {
  stdio: "inherit",
});
child.on("exit", (code) => process.exit(code ?? 0));
