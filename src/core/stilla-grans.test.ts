import { describe, expect, it } from "vitest";
import { createApogee } from "./index.js";
import { createMemoryStorage } from "../storage/memory.js";
import { createMemoryNotion } from "../notion/minne.js";
import { notionStruktur } from "./test-struktur.js";

const DAG = 86_400_000;

/** An Apogee with a Projekt in Ekonomi and two Personer, Anna and Erik (inaktiv after setup if asked). */
async function setup(storage = createMemoryStorage()) {
  let n = 0;
  let klocka = new Date("2026-11-24T10:00:00Z");
  const källa = createMemoryNotion();
  const apogee = createApogee({ storage, notion: källa, now: () => klocka, newId: () => `id${++n}` });
  const notion = notionStruktur(apogee, källa, storage);
  const anna = (await apogee.createPerson("Anna", null)).id;
  const erik = (await apogee.createPerson("Erik", anna)).id;
  const projekt = await notion.projekt("Kassan", "Ekonomi");
  const senare = (ms: number) => {
    klocka = new Date(klocka.getTime() + ms);
  };
  const scope = async (namn: string, läge = 30) => {
    const { id } = await apogee.addScope(projekt, { namn, ägare: anna }, anna);
    await apogee.moveScope(projekt, id, läge, anna);
    return id;
  };
  const stilla = async () => (await apogee.getProjekt(projekt)).scopes.map((s) => s.stilla);
  return { apogee, storage, notion, anna, erik, projekt, senare, scope, stilla, klocka: () => klocka };
}

describe("Stilla-gräns", () => {
  it("is 6 days and never changed when nothing is stored", async () => {
    const { apogee } = await setup();
    expect(await apogee.stillaGräns()).toEqual({ dagar: 6, ändrad: null });
  });

  it("the overview, the Funktionsområde and the Stjärnkarta count Stilla by the Stilla-gräns", async () => {
    const { apogee, notion, anna, projekt, senare, scope } = await setup();
    await scope("Prislista");
    senare(6 * DAG + 1);
    const [ekonomi] = await apogee.overview();
    expect(ekonomi!.stilla).toBe(1);
    expect((await apogee.getFunktionsområde(ekonomi!.id)).stilla).toBe(1);
    const karta = await apogee.stjärnkarta(anna);
    expect(karta.projekt.flatMap((p) => p.scopes.map((s) => s.stilla))).toEqual([true]);
    void notion;
    void projekt;
  });
});
