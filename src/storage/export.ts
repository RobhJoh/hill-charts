import type { Storage } from "../core/storage.js";
import { FORMAT_VERSION } from "./format.js";

/**
 * All of Apogee's data as the files of a JSON-file data directory (ADR 0001):
 * file name → content, where a `.json` file is a document and a `.jsonl` file
 * a log (one value per line). Written to disk, it is a data directory the
 * Node server can run on (APOGEE_DATA_DIR); see scripts/importera-export.mjs.
 * Read only through the Storage interface, so every adapter exports alike.
 */
export type Export = Record<string, unknown>;

export async function exportera(storage: Storage): Promise<Export> {
  const doc = (nyckel: string, värde: unknown) => ({ formatVersion: FORMAT_VERSION, [nyckel]: värde });
  const logg = (värden: unknown[]) => värden.map((v) => JSON.stringify(v) + "\n").join("");
  const filer: Export = {
    "funktionsomraden.json": doc("funktionsområden", await storage.listFunktionsområden()),
    "personer.json": doc("personer", await storage.listPersoner()),
    "personer.historik.jsonl": logg(await storage.readPersonerHistorik()),
    "installningar.json": doc("inställningar", await storage.readInställningar()),
  };
  const synkStatus = await storage.readSynkStatus();
  if (synkStatus) filer["synk.json"] = doc("synkStatus", synkStatus);
  for (const projekt of await storage.listProjekt()) {
    filer[`projekt/${projekt.id}.json`] = doc("projekt", projekt);
    filer[`projekt/${projekt.id}.historik.jsonl`] = logg(await storage.readHistorik(projekt.id));
  }
  return filer;
}
