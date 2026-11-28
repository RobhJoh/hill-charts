// Genomgång (#94): a fixed order through every Funktionsområde and Projekt.
import { describe, expect, it } from "vitest";
import { createApogee } from "./index.js";
import type { GenomgångPlats, GenomgångSteg } from "./index.js";
import { createMemoryStorage } from "../storage/memory.js";
import { createMemoryNotion } from "../notion/minne.js";
import { notionStruktur } from "./test-struktur.js";

/** An Apogee with one active Person, Anna; the structure is ticked in a fake Notion. */
async function setup() {
  const storage = createMemoryStorage();
  let n = 0;
  const källa = createMemoryNotion();
  const apogee = createApogee({ storage, notion: källa, now: () => new Date("2026-11-24T10:00:00Z"), newId: () => `id${++n}` });
  const notion = notionStruktur(apogee, källa, storage);
  const anna = (await apogee.createPerson("Anna", null)).id;

  const platsFör = (s: GenomgångSteg): GenomgångPlats =>
    s.typ === "funktionsområde"
      ? { typ: "funktionsområde", id: s.id! }
      : s.typ === "projekt"
        ? { typ: "projekt", id: s.id! }
        : { typ: "utan-funktionsområde" };

  /** The whole Genomgång as names, walked from `start` back to the first step and on to the last. */
  async function ordning(start: GenomgångPlats): Promise<string[]> {
    let plats = start;
    for (;;) {
      const g = await apogee.genomgång(plats);
      if (!g.föregående) break;
      plats = platsFör(g.föregående);
    }
    const namn: string[] = [];
    for (;;) {
      const g = await apogee.genomgång(plats);
      namn.push(await namnPå(plats));
      if (!g.nästa) break;
      plats = platsFör(g.nästa);
    }
    return namn;
  }
  async function namnPå(plats: GenomgångPlats): Promise<string> {
    if (plats.typ === "funktionsområde") return (await apogee.getFunktionsområde(plats.id)).namn;
    if (plats.typ === "projekt") return (await apogee.getProjekt(plats.id)).namn;
    return "Utan funktionsområde";
  }
  return { apogee, storage, notion, anna, ordning };
}

describe("Genomgång order", () => {
  it("goes through Funktionsområden in name order, each followed by its Projekt in name order", async () => {
    const { notion, ordning } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await notion.projekt("Sök", "Plattform");
    await notion.projekt("Bokslut", "Ekonomi");
    await notion.projekt("Arkiv", "Plattform");

    expect(await ordning({ typ: "projekt", id: kassan })).toEqual([
      "Ekonomi",
      "Bokslut",
      "Kassan",
      "Plattform",
      "Arkiv",
      "Sök",
    ]);
  });

  it("puts the Projekt with no Funktionsområde last, in name order", async () => {
    const { notion, ordning } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await notion.projekt("Sökindex");
    await notion.projekt("Arkiv");
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual([
      "Ekonomi",
      "Kassan",
      "Utan funktionsområde",
      "Arkiv",
      "Sökindex",
    ]);
  });

  it("follows Swedish and numeric name order", async () => {
    const { notion, ordning } = await setup();
    const fas = await notion.projekt("Fas 10", "Ärenden");
    await notion.projekt("fas 2", "Ärenden");
    await notion.projekt("Öppning", "Ärenden");
    await notion.projekt("Zon", "Ärenden");
    await notion.projekt("Ny", "Analys");
    await notion.projekt("Å", "Zebra");
    expect(await ordning({ typ: "projekt", id: fas })).toEqual([
      "Analys",
      "Ny",
      "Zebra",
      "Å",
      "Ärenden",
      "fas 2",
      "Fas 10",
      "Zon",
      "Öppning",
    ]);
  });

  it("never includes Borttagna Projekt or Funktionsområden", async () => {
    const { notion, ordning } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await notion.projekt("Moms", "Ekonomi");
    await notion.projekt("Sök", "Plattform");
    await notion.projekt("Arkiv");
    await notion.avbocka("Moms");
    await notion.avbocka("Sök"); // Plattform's last Projekt: Plattform becomes Borttaget too
    await notion.avbocka("Arkiv");
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan"]);
  });

  it("counts Avslutade Projekt as ordinary steps, marked Avslutat", async () => {
    const { apogee, notion, anna } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const moms = await notion.projekt("Moms", "Ekonomi");
    const { id } = await apogee.addScope(moms, { namn: "Deklaration", ägare: anna }, anna);
    await apogee.moveScope(moms, id, 100, anna);
    expect((await apogee.genomgång({ typ: "projekt", id: kassan })).nästa).toEqual({
      typ: "projekt",
      id: moms,
      namn: "Moms",
      avslutat: true,
    });
  });
});

describe("Genomgång at a place", () => {
  it("gives the neighbours, the position and the group", async () => {
    const { apogee, notion } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const bokslut = await notion.projekt("Bokslut", "Ekonomi");
    const ekonomi = await notion.funktionsområdeId("Ekonomi");
    const sök = await notion.projekt("Sök", "Plattform");
    const plattform = await notion.funktionsområdeId("Plattform");

    expect(await apogee.genomgång({ typ: "projekt", id: kassan })).toEqual({
      föregående: { typ: "projekt", id: bokslut, namn: "Bokslut", avslutat: false },
      nästa: { typ: "funktionsområde", id: plattform, namn: "Plattform", avslutat: false },
      position: { nummer: 3, antal: 5 },
      grupp: "Ekonomi",
    });
    expect(await apogee.genomgång({ typ: "funktionsområde", id: plattform })).toMatchObject({
      position: { nummer: 4, antal: 5 },
      grupp: "Plattform",
      nästa: { id: sök },
    });
    expect((await apogee.genomgång({ typ: "funktionsområde", id: ekonomi })).grupp).toBe("Ekonomi");
  });

  it("stops at both ends instead of wrapping around", async () => {
    const { apogee, notion } = await setup();
    await notion.projekt("Kassan", "Ekonomi");
    const ekonomi = await notion.funktionsområdeId("Ekonomi");
    const sök = await notion.projekt("Sök");

    const först = await apogee.genomgång({ typ: "funktionsområde", id: ekonomi });
    expect(först.föregående).toBeNull();
    expect(först.position).toEqual({ nummer: 1, antal: 4 });
    const sist = await apogee.genomgång({ typ: "projekt", id: sök });
    expect(sist.nästa).toBeNull();
    expect(sist).toMatchObject({ position: { nummer: 4, antal: 4 }, grupp: "Utan funktionsområde" });
  });

  it("a Borttaget Projekt has no neighbours and no position", async () => {
    const { apogee, notion } = await setup();
    await notion.projekt("Kassan", "Ekonomi");
    const moms = await notion.projekt("Moms", "Ekonomi");
    await notion.avbocka("Moms");
    expect(await apogee.genomgång({ typ: "projekt", id: moms })).toEqual({
      föregående: null,
      nästa: null,
      position: null,
      grupp: "Ekonomi",
    });
  });

  it("an unknown id is not found", async () => {
    const { apogee } = await setup();
    await expect(apogee.genomgång({ typ: "projekt", id: "saknas" })).rejects.toMatchObject({ code: "finns-inte" });
    await expect(apogee.genomgång({ typ: "funktionsområde", id: "saknas" })).rejects.toMatchObject({
      code: "finns-inte",
    });
  });
});

describe("Utan funktionsområde in the Genomgång (#95)", () => {
  it("is its own step after the last Funktionsområde's Projekt and before its own Projekt", async () => {
    const { apogee, notion } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const arkiv = await notion.projekt("Arkiv");

    expect(await apogee.genomgång({ typ: "utan-funktionsområde" })).toEqual({
      föregående: { typ: "projekt", id: kassan, namn: "Kassan", avslutat: false },
      nästa: { typ: "projekt", id: arkiv, namn: "Arkiv", avslutat: false },
      position: { nummer: 3, antal: 4 },
      grupp: "Utan funktionsområde",
    });
    expect((await apogee.genomgång({ typ: "projekt", id: kassan })).nästa).toEqual({
      typ: "utan-funktionsområde",
      id: null,
      namn: "Utan funktionsområde",
      avslutat: false,
    });
  });

  it("is left out when it has no Projekt", async () => {
    const { apogee, notion, ordning } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await notion.projekt("Arkiv");
    await notion.avbocka("Arkiv");
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan"]);
    // Its page still exists (it lists the Borttagna Projekt): outside the Genomgång.
    expect(await apogee.genomgång({ typ: "utan-funktionsområde" })).toEqual({
      föregående: { typ: "projekt", id: kassan, namn: "Kassan", avslutat: false },
      nästa: null,
      position: null,
      grupp: "Utan funktionsområde",
    });
  });

  it("is not found when every Projekt has a Funktionsområde", async () => {
    const { apogee, notion } = await setup();
    await notion.projekt("Kassan", "Ekonomi");
    await expect(apogee.genomgång({ typ: "utan-funktionsområde" })).rejects.toMatchObject({ code: "finns-inte" });
  });
});
