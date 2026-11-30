import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import type { Storage } from "../core/storage.js";
import { exportera } from "./export.js";
import { createJsonFileStorage } from "./json-file.js";
import { createSqliteStorage } from "./sqlite.js";
import { nodeSql } from "./sqlite.testing.js";

async function fyll(storage: Storage) {
  await storage.saveFunktionsområden([{ id: "f1", namn: "Kassa", skapad: "2026-11-24T10:00:00.000Z" }]);
  await storage.savePersoner([{ id: "a1", namn: "Ada", aktiv: true, skapad: "2026-11-24T10:00:00.000Z" }]);
  await storage.appendPersonHändelse({
    id: "h1",
    typ: "ny",
    personId: "a1",
    vem: null,
    tid: "2026-11-24T10:00:00.000Z",
    förraNamn: null,
    nyttNamn: "Ada",
  });
  await storage.saveInställningar({ stillaGräns: { dagar: 10, vem: "a1", tid: "2026-11-28T10:00:00.000Z" } });
  await storage.saveSynkStatus({ senastHämtat: "2026-11-30T12:00:00.000Z", fel: null });
  await storage.saveProjekt({ id: "p1", namn: "Betalning", funktionsområdeId: "f1", skapad: "2026-11-24T10:00:00.000Z" });
  for (const [id, läge] of [["u1", 10], ["u2", 40]] as const) {
    await storage.appendUppdatering("p1", {
      id,
      typ: "flytt",
      vem: "a1",
      tid: "2026-11-24T10:00:00.000Z",
      ändringar: [{ scopeId: "s1", före: null, efter: { namn: "Kort", läge, ägare: "a1" } }],
    });
  }
}

async function läsAllt(storage: Storage) {
  return {
    funktionsområden: await storage.listFunktionsområden(),
    personer: await storage.listPersoner(),
    personerHistorik: await storage.readPersonerHistorik(),
    inställningar: await storage.readInställningar(),
    synkStatus: await storage.readSynkStatus(),
    projekt: await storage.listProjekt(),
    historik: await storage.readHistorik("p1"),
  };
}

describe("exportera", () => {
  it("writes the files of a data directory, which the JSON-file storage reads back unchanged", async () => {
    const sqlite = createSqliteStorage(nodeSql());
    await fyll(sqlite);
    const filer = await exportera(sqlite);

    // As scripts/importera-export.mjs writes them.
    const dir = await mkdtemp(join(tmpdir(), "apogee-export-"));
    for (const [namn, innehåll] of Object.entries(JSON.parse(JSON.stringify(filer)) as Record<string, unknown>)) {
      await mkdir(dirname(join(dir, namn)), { recursive: true });
      const text = namn.endsWith(".jsonl") ? String(innehåll) : JSON.stringify(innehåll);
      await writeFile(join(dir, namn), text);
    }
    expect(await läsAllt(createJsonFileStorage(dir))).toEqual(await läsAllt(sqlite));
    expect((await läsAllt(sqlite)).historik).toHaveLength(2);
  });
});
