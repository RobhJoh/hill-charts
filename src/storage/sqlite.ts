import type { Storage } from "../core/storage.js";
import type { PersonHändelse, ProjektId, Uppdatering } from "../core/types.js";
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
 * The slice of a SQLite database this adapter needs: the shape of a Durable
 * Object's `ctx.storage.sql` (Cloudflare), which tests stand in for with
 * node:sqlite.
 */
export type Sql = {
  exec(query: string, ...bindings: (string | number | null)[]): { toArray(): Record<string, unknown>[] };
};

/**
 * Storage in SQLite (ADR 0004), for the Durable Object on Cloudflare. The
 * same documents as the JSON files (ADR 0001), each a JSON text with its
 * `formatVersion` and upgraded on read, so an export reads like a data
 * directory:
 *
 *   dokument(namn, json)              funktionsomraden, personer, installningar, synk
 *   projekt(id, json)                 one document per Projekt
 *   historik(nr, projekt_id, json)    every Uppdatering, in append order
 *   personer_historik(nr, json)       the Personer-historik, in append order
 *
 * Every method is one statement, or several with no await between them, which
 * a Durable Object commits together.
 */
export function createSqliteStorage(sql: Sql): Storage {
  sql.exec(`CREATE TABLE IF NOT EXISTS dokument (namn TEXT PRIMARY KEY, json TEXT NOT NULL)`);
  sql.exec(`CREATE TABLE IF NOT EXISTS projekt (id TEXT PRIMARY KEY, json TEXT NOT NULL)`);
  sql.exec(
    `CREATE TABLE IF NOT EXISTS historik (nr INTEGER PRIMARY KEY AUTOINCREMENT, projekt_id TEXT NOT NULL, json TEXT NOT NULL)`,
  );
  sql.exec(`CREATE INDEX IF NOT EXISTS historik_projekt ON historik (projekt_id, nr)`);
  sql.exec(`CREATE TABLE IF NOT EXISTS personer_historik (nr INTEGER PRIMARY KEY AUTOINCREMENT, json TEXT NOT NULL)`);

  const läsDokument = (namn: string): unknown => {
    const [rad] = sql.exec(`SELECT json FROM dokument WHERE namn = ?`, namn).toArray();
    return rad === undefined ? undefined : JSON.parse(rad.json as string);
  };
  const sparaDokument = (namn: string, doc: object) => {
    sql.exec(
      `INSERT INTO dokument (namn, json) VALUES (?, ?) ON CONFLICT (namn) DO UPDATE SET json = excluded.json`,
      namn,
      JSON.stringify({ formatVersion: FORMAT_VERSION, ...doc }),
    );
  };
  const jsonRader = (query: string, ...bindings: string[]) =>
    sql.exec(query, ...bindings).toArray().map((rad) => JSON.parse(rad.json as string) as unknown);

  return {
    async listFunktionsområden() {
      const doc = läsDokument("funktionsomraden");
      return doc === undefined ? [] : upgradeFunktionsområden(doc);
    },
    async saveFunktionsområden(funktionsområden) {
      sparaDokument("funktionsomraden", { funktionsområden });
    },

    async listPersoner() {
      const doc = läsDokument("personer");
      return doc === undefined ? [] : upgradePersoner(doc);
    },
    async savePersoner(personer) {
      sparaDokument("personer", { personer });
    },
    async appendPersonHändelse(händelse) {
      sql.exec(`INSERT INTO personer_historik (json) VALUES (?)`, JSON.stringify(händelse));
    },
    async readPersonerHistorik() {
      return jsonRader(`SELECT json FROM personer_historik ORDER BY nr`) as PersonHändelse[];
    },

    async readInställningar() {
      const doc = läsDokument("installningar");
      return doc === undefined ? {} : upgradeInställningar(doc);
    },
    async saveInställningar(inställningar) {
      sparaDokument("installningar", { inställningar });
    },

    async readSynkStatus() {
      const doc = läsDokument("synk");
      return doc === undefined ? undefined : upgradeSynkStatus(doc);
    },
    async saveSynkStatus(synkStatus) {
      sparaDokument("synk", { synkStatus });
    },

    async listProjekt() {
      return jsonRader(`SELECT json FROM projekt`).map(upgradeProjekt);
    },
    async getProjekt(id: ProjektId) {
      const [doc] = jsonRader(`SELECT json FROM projekt WHERE id = ?`, id);
      return doc === undefined ? undefined : upgradeProjekt(doc);
    },
    async saveProjekt(projekt) {
      sql.exec(
        `INSERT INTO projekt (id, json) VALUES (?, ?) ON CONFLICT (id) DO UPDATE SET json = excluded.json`,
        projekt.id,
        JSON.stringify({ formatVersion: FORMAT_VERSION, projekt }),
      );
    },
    async eraseProjekt(id) {
      sql.exec(`DELETE FROM projekt WHERE id = ?`, id);
      sql.exec(`DELETE FROM historik WHERE projekt_id = ?`, id);
    },

    async appendUppdatering(projektId, uppdatering) {
      sql.exec(`INSERT INTO historik (projekt_id, json) VALUES (?, ?)`, projektId, JSON.stringify(uppdatering));
    },
    async readHistorik(projektId) {
      const rader = jsonRader(`SELECT json FROM historik WHERE projekt_id = ? ORDER BY nr`, projektId);
      return (rader as Uppdatering[]).flatMap(uppgraderaUppdatering);
    },
  };
}
