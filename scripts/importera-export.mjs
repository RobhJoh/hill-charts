// Writes a backup from `GET /api/export` as a JSON-file data directory, which
// the Node server runs on (APOGEE_DATA_DIR). See src/storage/export.ts.
//
//   curl -fsS https://<host>/api/export -o apogee-export.json
//   node scripts/importera-export.mjs apogee-export.json data-backup
//   APOGEE_DATA_DIR=data-backup npm start
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join, normalize, sep } from "node:path";

const [exportFil, katalog] = process.argv.slice(2);
if (!exportFil || !katalog) {
  console.error("Användning: node scripts/importera-export.mjs <export.json> <tom katalog>");
  process.exit(1);
}
const befintligt = await readdir(katalog).catch(() => []);
if (befintligt.length > 0) {
  console.error(`${katalog} är inte tom; välj en ny katalog.`);
  process.exit(1);
}
const filer = JSON.parse(await readFile(exportFil, "utf8"));
const rot = normalize(join(katalog, "x")).slice(0, -1);
for (const [namn, innehåll] of Object.entries(filer)) {
  const fil = normalize(join(katalog, namn));
  if (!fil.startsWith(rot) || !/^[\w./-]+\.(json|jsonl)$/u.test(namn)) throw new Error(`Ogiltigt filnamn: ${namn}`);
  await mkdir(dirname(fil), { recursive: true });
  const text = namn.endsWith(".jsonl") ? String(innehåll) : JSON.stringify(innehåll, null, 2) + "\n";
  await writeFile(fil, text);
}
console.log(`${Object.keys(filer).length} filer skrivna till ${katalog}${sep}`);
