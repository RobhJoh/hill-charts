// Genomgång (#94): a fixed order through every Funktionsområde and Projekt.
import { describe, expect, it } from "vitest";
import { createApogee } from "./index.js";
import type { GenomgångPlats } from "./index.js";
import { createMemoryStorage } from "../storage/memory.js";
import { createMemoryNotion } from "../notion/minne.js";
import { notionStruktur } from "./test-struktur.js";

const DAG = 86_400_000;

/** An Apogee with one active Person, Anna; the structure is ticked in a fake Notion. */
async function setup() {
  const storage = createMemoryStorage();
  let n = 0;
  let klocka = new Date("2026-11-24T10:00:00Z");
  const källa = createMemoryNotion();
  const apogee = createApogee({ storage, notion: källa, now: () => klocka, newId: () => `id${++n}` });
  const notion = notionStruktur(apogee, källa, storage);
  const anna = (await apogee.createPerson("Anna", null)).id;

  /** The Genomgång at a place that is not Borttaget. */
  async function vid(plats: GenomgångPlats) {
    const g = await apogee.genomgång(plats);
    if (!g) throw new Error("Borttaget: no Genomgång");
    return g;
  }

  /** The whole Genomgång as names, walked from `start` back to the first step and on to the last. */
  async function ordning(start: GenomgångPlats): Promise<string[]> {
    let plats = start;
    for (;;) {
      const g = await vid(plats);
      if (!g.föregående) break;
      plats = g.föregående; // A step is a place.
    }
    const namn: string[] = [];
    for (;;) {
      const g = await vid(plats);
      namn.push(await namnPå(plats));
      if (!g.nästa) break;
      plats = g.nästa;
    }
    return namn;
  }
  async function namnPå(plats: GenomgångPlats): Promise<string> {
    if (plats.typ === "funktionsområde") return (await apogee.getFunktionsområde(plats.id)).namn;
    if (plats.typ === "projekt") return (await apogee.getProjekt(plats.id)).namn;
    return "Utan funktionsområde";
  }
  const senare = (dagar: number) => {
    klocka = new Date(klocka.getTime() + dagar * DAG);
  };
  /** Gives the Projekt one Scope and moves it to Läge 100: the Projekt becomes Avslutat now. */
  async function avsluta(projekt: string) {
    const { id } = await apogee.addScope(projekt, { namn: "Sista", ägare: anna }, anna);
    await apogee.moveScope(projekt, id, 100, anna);
    return id;
  }
  return { apogee, storage, notion, anna, vid, ordning, senare, avsluta };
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
    const { apogee, vid, notion, anna } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const moms = await notion.projekt("Moms", "Ekonomi");
    const { id } = await apogee.addScope(moms, { namn: "Deklaration", ägare: anna }, anna);
    await apogee.moveScope(moms, id, 100, anna);
    expect((await vid({ typ: "projekt", id: kassan })).nästa).toEqual({
      typ: "projekt",
      id: moms,
      namn: "Moms",
      avslutat: true,
    });
  });
});

describe("Genomgång at a place", () => {
  it("gives the neighbours, the position and the group", async () => {
    const { apogee, vid, notion } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const bokslut = await notion.projekt("Bokslut", "Ekonomi");
    const ekonomi = await notion.funktionsområdeId("Ekonomi");
    const sök = await notion.projekt("Sök", "Plattform");
    const plattform = await notion.funktionsområdeId("Plattform");

    expect(await vid({ typ: "projekt", id: kassan })).toEqual({
      föregående: { typ: "projekt", id: bokslut, namn: "Bokslut", avslutat: false },
      nästa: { typ: "funktionsområde", id: plattform, namn: "Plattform", avslutat: false },
      position: { nummer: 3, antal: 5 },
      grupp: "Ekonomi",
    });
    expect(await vid({ typ: "funktionsområde", id: plattform })).toMatchObject({
      position: { nummer: 4, antal: 5 },
      grupp: "Plattform",
      nästa: { id: sök },
    });
    expect((await vid({ typ: "funktionsområde", id: ekonomi })).grupp).toBe("Ekonomi");
  });

  it("stops at both ends instead of wrapping around", async () => {
    const { apogee, vid, notion } = await setup();
    await notion.projekt("Kassan", "Ekonomi");
    const ekonomi = await notion.funktionsområdeId("Ekonomi");
    const sök = await notion.projekt("Sök");

    const först = await vid({ typ: "funktionsområde", id: ekonomi });
    expect(först.föregående).toBeNull();
    expect(först.position).toEqual({ nummer: 1, antal: 4 });
    const sist = await vid({ typ: "projekt", id: sök });
    expect(sist.nästa).toBeNull();
    expect(sist).toMatchObject({ position: { nummer: 4, antal: 4 }, grupp: "Utan funktionsområde" });
  });

  it("a Borttaget Projekt has no Genomgång (its page shows no bar)", async () => {
    const { apogee, notion } = await setup();
    await notion.projekt("Kassan", "Ekonomi");
    const moms = await notion.projekt("Moms", "Ekonomi");
    await notion.avbocka("Moms");
    expect(await apogee.genomgång({ typ: "projekt", id: moms })).toBeNull();
  });

  it("a Borttaget Funktionsområde has no Genomgång (its page shows no bar)", async () => {
    const { apogee, notion } = await setup();
    await notion.projekt("Kassan", "Ekonomi");
    await notion.projekt("Sök", "Plattform");
    const plattform = await notion.funktionsområdeId("Plattform");
    await notion.avbocka("Sök"); // Plattform's last Projekt: Plattform becomes Borttaget too
    expect(await apogee.genomgång({ typ: "funktionsområde", id: plattform })).toBeNull();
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
    const { apogee, vid, notion } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const arkiv = await notion.projekt("Arkiv");

    expect(await vid({ typ: "utan-funktionsområde" })).toEqual({
      föregående: { typ: "projekt", id: kassan, namn: "Kassan", avslutat: false },
      nästa: { typ: "projekt", id: arkiv, namn: "Arkiv", avslutat: false },
      position: { nummer: 3, antal: 4 },
      grupp: "Utan funktionsområde",
    });
    expect((await vid({ typ: "projekt", id: kassan })).nästa).toEqual({
      typ: "utan-funktionsområde",
      namn: "Utan funktionsområde",
      avslutat: false,
    });
  });

  it("is left out when it has no Projekt", async () => {
    const { apogee, vid, notion, ordning } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await notion.projekt("Arkiv");
    await notion.avbocka("Arkiv");
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan"]);
    // Its page still exists (it lists the Borttagna Projekt): outside the Genomgång.
    expect(await vid({ typ: "utan-funktionsområde" })).toEqual({
      föregående: { typ: "projekt", id: kassan, namn: "Kassan", avslutat: false },
      nästa: null,
      position: null,
      grupp: "Utan funktionsområde",
    });
  });

  it("is not found when every Projekt has a Funktionsområde", async () => {
    const { apogee, vid, notion } = await setup();
    await notion.projekt("Kassan", "Ekonomi");
    await expect(apogee.genomgång({ typ: "utan-funktionsområde" })).rejects.toMatchObject({ code: "finns-inte" });
  });

  it("is left out when none of its Projekt is included, such as all Avslutat more than 7 days ago", async () => {
    const { apogee, vid, notion, ordning, senare, avsluta } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await avsluta(await notion.projekt("Arkiv"));
    await avsluta(await notion.projekt("Gallring"));
    senare(6);
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual([
      "Ekonomi",
      "Kassan",
      "Utan funktionsområde",
      "Arkiv",
      "Gallring",
    ]);
    senare(2);
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan"]);
    expect(await vid({ typ: "utan-funktionsområde" })).toEqual({
      föregående: { typ: "projekt", id: kassan, namn: "Kassan", avslutat: false },
      nästa: null,
      position: null,
      grupp: "Utan funktionsområde",
    });
  });
});

describe("Avslutade in the Genomgång", () => {
  it("keeps a Projekt Avslutat 6 days ago, after the others in its Funktionsområde, marked Avslutat", async () => {
    const { apogee, vid, notion, ordning, senare, avsluta } = await setup();
    const arkiv = await notion.projekt("Arkiv", "Ekonomi");
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await notion.projekt("Sök", "Plattform");
    await avsluta(arkiv);
    senare(6);
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan", "Arkiv", "Plattform", "Sök"]);
    expect((await vid({ typ: "projekt", id: kassan })).nästa).toMatchObject({ namn: "Arkiv", avslutat: true });
  });

  it("keeps a Projekt Avslutat exactly 7 × 24 hours ago: only more than that is left out", async () => {
    const { notion, ordning, senare, avsluta } = await setup();
    const arkiv = await notion.projekt("Arkiv", "Ekonomi");
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await avsluta(arkiv);
    senare(7);
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan", "Arkiv"]);
    senare(1 / DAG); // one millisecond more
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan"]);
  });

  it("leaves out a Projekt Avslutat 8 days ago", async () => {
    const { notion, ordning, senare, avsluta } = await setup();
    const arkiv = await notion.projekt("Arkiv", "Ekonomi");
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await avsluta(arkiv);
    senare(8);
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan"]);
  });

  it("counts from the latest time when a Projekt was re-opened and Avslutat again", async () => {
    const { apogee, vid, notion, anna, ordning, senare, avsluta } = await setup();
    const arkiv = await notion.projekt("Arkiv", "Ekonomi");
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const sista = await avsluta(arkiv);
    senare(10);
    await apogee.moveScope(arkiv, sista, 80, anna);
    senare(1);
    await apogee.moveScope(arkiv, sista, 100, anna);
    senare(6);
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan", "Arkiv"]);
    senare(2);
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan"]);
  });

  it("keeps a Funktionsområde that became Avslutat in the last 7 days, from its latest Projekt", async () => {
    const { apogee, vid, notion, ordning, senare, avsluta } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const arkiv = await notion.projekt("Arkiv", "Arkivering");
    const gallring = await notion.projekt("Gallring", "Arkivering");
    const arkivering = await notion.funktionsområdeId("Arkivering");
    await avsluta(gallring);
    senare(5);
    await avsluta(arkiv);
    senare(6); // Gallring 11 days ago, Arkiv and so Arkivering 6 days ago
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Arkivering", "Arkiv", "Ekonomi", "Kassan"]);
    expect((await vid({ typ: "projekt", id: arkiv })).föregående).toEqual({
      typ: "funktionsområde",
      id: arkivering,
      namn: "Arkivering",
      avslutat: true,
    });
  });

  it("skips a Funktionsområde Avslutat longer ago together with all its Projekt", async () => {
    const { notion, ordning, senare, avsluta } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    await avsluta(await notion.projekt("Arkiv", "Arkivering"));
    senare(1);
    await avsluta(await notion.projekt("Gallring", "Arkivering"));
    senare(8);
    expect(await ordning({ typ: "projekt", id: kassan })).toEqual(["Ekonomi", "Kassan"]);
  });

  it("gives a place outside the Genomgång the nearest included steps around where it would be, and no position", async () => {
    const { apogee, vid, notion, senare, avsluta } = await setup();
    const kassan = await notion.projekt("Kassan", "Ekonomi");
    const arkiv = await notion.projekt("Arkiv", "Ekonomi");
    const moms = await notion.projekt("Moms", "Ekonomi");
    const gallring = await notion.projekt("Gallring", "Förvaring");
    const förvaring = await notion.funktionsområdeId("Förvaring");
    const sök = await notion.projekt("Sök", "Plattform");
    const plattform = await notion.funktionsområdeId("Plattform");
    await avsluta(moms);
    await avsluta(gallring);
    senare(1);
    await avsluta(arkiv);
    senare(7.5); // Moms and Förvaring 8½ days ago, Arkiv 7½ days ago: all left out
    // Full list: Ekonomi, Kassan, Arkiv, Moms, Förvaring, Gallring, Plattform, Sök
    expect(await vid({ typ: "projekt", id: moms })).toEqual({
      föregående: { typ: "projekt", id: kassan, namn: "Kassan", avslutat: false },
      nästa: { typ: "funktionsområde", id: plattform, namn: "Plattform", avslutat: false },
      position: null,
      grupp: "Ekonomi",
    });
    expect(await vid({ typ: "funktionsområde", id: förvaring })).toMatchObject({
      föregående: { id: kassan },
      nästa: { id: plattform },
      position: null,
      grupp: "Förvaring",
    });
    expect(await vid({ typ: "projekt", id: gallring })).toMatchObject({
      föregående: { id: kassan },
      nästa: { id: plattform },
      position: null,
      grupp: "Förvaring",
    });
    expect((await vid({ typ: "projekt", id: sök })).position).toEqual({ nummer: 4, antal: 4 });
  });
});
