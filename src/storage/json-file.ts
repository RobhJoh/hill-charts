import { randomBytes } from "node:crypto";
import { appendFile, mkdir, open, readdir, readFile, rename, rm } from "node:fs/promises";
import { join } from "node:path";
import type { Storage } from "../core/storage.js";
import type { PersonHändelse, Projekt, ProjektId, Uppdatering } from "../core/types.js";
import {
  FORMAT_VERSION,
  upgradeFunktionsområden,
  upgradeInställningar,
  upgradePersoner,
  upgradeProjekt,
  upgradeSynkStatus,
  uppgraderaUppdatering,
} from "./format.js";

/**
 * Storage as JSON files in one directory (ADR 0001):
 *
 *   funktionsomraden.json         all Funktionsområden
 *   personer.json                 all Personer
 *   personer.historik.jsonl       the Personer-historik, one change per line
 *   installningar.json            the settings for all of Apogee
 *   synk.json                     the Notion sync status
 *   projekt/<id>.json             one document per Projekt
 *   projekt/<id>.historik.jsonl   the Projekt's Historik, one Uppdatering per line
 *
 * Documents are written to a temp file and renamed into place, so a crash
 * leaves either the old or the new document. A Historik line cut off by a
 * crash is skipped on read. Every document carries `formatVersion` and is
 * upgraded on read; see `upgrade` below. Historik lines carry no version and
 * are upgraded on read by shape; see `uppgraderaUppdatering`.
 */
export function createJsonFileStorage(dir: string): Storage {
  const projektDir = join(dir, "projekt");
  const foFile = join(dir, "funktionsomraden.json");
  const personerFile = join(dir, "personer.json");
  const personerHistorikFile = join(dir, "personer.historik.jsonl");
  const inställningarFile = join(dir, "installningar.json");
  const synkFile = join(dir, "synk.json");
  const projektFile = (id: ProjektId) => join(projektDir, `${id}.json`);
  const historikFile = (id: ProjektId) => join(projektDir, `${id}.historik.jsonl`);

  async function getProjekt(id: ProjektId): Promise<Projekt | undefined> {
    if (!isSafeId(id)) return undefined;
    const doc = await readDocument(projektFile(id));
    return doc === undefined ? undefined : upgradeProjekt(doc);
  }

  return {
    getProjekt,

    async listFunktionsområden() {
      const doc = await readDocument(foFile);
      return doc === undefined ? [] : upgradeFunktionsområden(doc);
    },

    async saveFunktionsområden(all) {
      await writeDocument(foFile, { formatVersion: FORMAT_VERSION, funktionsområden: all });
    },

    async listPersoner() {
      const doc = await readDocument(personerFile);
      return doc === undefined ? [] : upgradePersoner(doc);
    },

    async savePersoner(all) {
      await writeDocument(personerFile, { formatVersion: FORMAT_VERSION, personer: all });
    },

    async appendPersonHändelse(händelse) {
      await mkdir(dir, { recursive: true });
      await appendLine(personerHistorikFile, händelse);
    },

    async readPersonerHistorik() {
      const text = await readText(personerHistorikFile);
      return text === undefined ? [] : parseLog<PersonHändelse>(text);
    },

    async readInställningar() {
      const doc = await readDocument(inställningarFile);
      return doc === undefined ? {} : upgradeInställningar(doc);
    },

    async saveInställningar(inställningar) {
      await writeDocument(inställningarFile, { formatVersion: FORMAT_VERSION, inställningar });
    },

    async readSynkStatus() {
      const doc = await readDocument(synkFile);
      return doc === undefined ? undefined : upgradeSynkStatus(doc);
    },

    async saveSynkStatus(synkStatus) {
      await writeDocument(synkFile, { formatVersion: FORMAT_VERSION, synkStatus });
    },

    async listProjekt() {
      let names: string[];
      try {
        names = await readdir(projektDir);
      } catch (error) {
        if (isNotFound(error)) return [];
        throw error;
      }
      const ids = names
        .filter((name) => name.endsWith(".json"))
        .map((name) => name.slice(0, -".json".length))
        .filter(isSafeId);
      const all = await Promise.all(ids.map(getProjekt));
      return all.filter((p): p is Projekt => p !== undefined);
    },

    async saveProjekt(projekt) {
      requireSafeId(projekt.id);
      await mkdir(projektDir, { recursive: true });
      await writeDocument(projektFile(projekt.id), { formatVersion: FORMAT_VERSION, projekt });
    },

    async eraseProjekt(id) {
      if (!isSafeId(id)) return;
      // The document first: once it is gone the Projekt no longer exists,
      // so a crash in between leaves at worst an orphaned Historik.
      await rm(projektFile(id), { force: true });
      await rm(historikFile(id), { force: true });
    },

    async appendUppdatering(projektId, uppdatering) {
      requireSafeId(projektId);
      await mkdir(projektDir, { recursive: true });
      await appendLine(historikFile(projektId), uppdatering);
    },

    async readHistorik(projektId) {
      if (!isSafeId(projektId)) return [];
      const text = await readText(historikFile(projektId));
      return text === undefined ? [] : parseLog<Uppdatering>(text).flatMap(uppgraderaUppdatering);
    },
  };
}

// ---------- Historik log ----------

/** Appends one JSON line to a log, after dropping any cut-off last line. */
async function appendLine(file: string, value: unknown): Promise<void> {
  await terminateCutOffLine(file);
  await appendFile(file, JSON.stringify(value) + "\n", { flush: true });
}

function parseLog<T>(text: string): T[] {
  const lines = text.split("\n");
  // A complete log ends with "\n", so the last element is "". Anything else
  // there is a line cut off by a crash mid-append: skip it.
  lines.pop();
  return lines.filter((line) => line.trim() !== "").map((line) => JSON.parse(line) as T);
}

/**
 * If a crash left a cut-off last line, drop it before appending, so the next
 * Uppdatering starts on a line of its own instead of being glued to it.
 */
async function terminateCutOffLine(file: string): Promise<void> {
  const text = await readText(file);
  if (text === undefined || text === "" || text.endsWith("\n")) return;
  const keep = text.slice(0, text.lastIndexOf("\n") + 1);
  await writeAtomically(file, keep);
}

// ---------- files ----------

async function readText(file: string): Promise<string | undefined> {
  try {
    return await readFile(file, "utf8");
  } catch (error) {
    if (isNotFound(error)) return undefined;
    throw error;
  }
}

async function readDocument(file: string): Promise<unknown> {
  const text = await readText(file);
  return text === undefined ? undefined : JSON.parse(text);
}

async function writeDocument(file: string, doc: unknown): Promise<void> {
  await writeAtomically(file, JSON.stringify(doc, null, 2) + "\n");
}

/** Write to a temp file, flush it to disk, then rename it over the target. */
async function writeAtomically(file: string, text: string): Promise<void> {
  const temp = `${file}.${randomBytes(6).toString("hex")}.tmp`;
  try {
    const handle = await open(temp, "w");
    try {
      await handle.writeFile(text, "utf8");
      await handle.sync();
    } finally {
      await handle.close();
    }
    await rename(temp, file);
  } catch (error) {
    await rm(temp, { force: true });
    throw error;
  }
}

function isNotFound(error: unknown): boolean {
  return (error as NodeJS.ErrnoException)?.code === "ENOENT";
}

const SAFE_ID = /^[A-Za-z0-9_-]{1,64}$/;

function isSafeId(id: string): boolean {
  return SAFE_ID.test(id);
}

function requireSafeId(id: string): void {
  if (!isSafeId(id)) throw new Error(`Unsafe id for a file name: ${JSON.stringify(id)}`);
}
