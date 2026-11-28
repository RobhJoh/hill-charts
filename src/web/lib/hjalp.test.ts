import { describe, expect, it } from "vitest";
import { STILLA_EFTER_DAGAR } from "../../core/index.js";
import { ANKARE, exempelScopes, hjälpHref, KRÖNET, MIDDAGEN, stega } from "./hjalp.js";

describe("Middagen", () => {
  it("has six stages, each with a line of text", () => {
    expect(MIDDAGEN).toHaveLength(6);
    for (const steg of MIDDAGEN) expect(steg.text.trim()).not.toBe("");
  });

  it("climbs from Läge 0 to 100 and never slides back", () => {
    const lägen = MIDDAGEN.map((s) => s.läge);
    expect(lägen[0]).toBe(0);
    expect(lägen.at(-1)).toBe(100);
    for (let i = 1; i < lägen.length; i++) expect(lägen[i]).toBeGreaterThanOrEqual(lägen[i - 1]!);
  });

  it("stops exactly once at Krönet", () => {
    expect(MIDDAGEN.filter((s) => s.läge === KRÖNET)).toHaveLength(1);
    expect(KRÖNET).toBe(50);
  });
});

describe("stepping through Middagen", () => {
  it("moves one stage at a time with Nästa and Föregående", () => {
    expect(stega(0, "nästa")).toBe(1);
    expect(stega(3, "nästa")).toBe(4);
    expect(stega(3, "föregående")).toBe(2);
  });

  it("stops at the first and the last stage", () => {
    expect(stega(0, "föregående")).toBe(0);
    expect(stega(5, "nästa")).toBe(5);
  });
});

describe("section anchors", () => {
  it("names the four sections the spec links to", () => {
    expect(ANKARE).toEqual({
      middagen: "middagen",
      läsaDiagrammet: "las-diagrammet",
      stilla: "stilla",
      såAnvänderViDen: "sa-anvander-vi-den",
    });
  });

  it("are unique and URL-safe", () => {
    const ankare = Object.values(ANKARE);
    expect(new Set(ankare).size).toBe(ankare.length);
    for (const a of ankare) {
      expect(a).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(encodeURIComponent(a)).toBe(a);
    }
  });

  it("links to the help page at a section", () => {
    expect(hjälpHref(ANKARE.läsaDiagrammet)).toBe("/hjalp#las-diagrammet");
    expect(hjälpHref()).toBe("/hjalp");
  });
});

describe("the example Scopes for Läsa diagrammet", () => {
  const EXEMPEL_SCOPES = exempelScopes(new Date("2026-11-28T12:00:00Z"));

  it("stand on both Utforskar and Genomför", () => {
    expect(EXEMPEL_SCOPES.some((s) => s.läge < KRÖNET)).toBe(true);
    expect(EXEMPEL_SCOPES.some((s) => s.läge > KRÖNET)).toBe(true);
  });

  it("include exactly one Stilla, unmoved for more than 14 days", () => {
    const stilla = EXEMPEL_SCOPES.filter((s) => s.stilla);
    expect(stilla).toHaveLength(1);
    expect(stilla[0]!.stillaDagar).toBeGreaterThan(STILLA_EFTER_DAGAR);
    for (const s of EXEMPEL_SCOPES.filter((s) => !s.stilla)) expect(s.stillaDagar).toBeLessThanOrEqual(STILLA_EFTER_DAGAR);
  });

  it("have unique ids and names", () => {
    expect(new Set(EXEMPEL_SCOPES.map((s) => s.id)).size).toBe(EXEMPEL_SCOPES.length);
    expect(new Set(EXEMPEL_SCOPES.map((s) => s.namn)).size).toBe(EXEMPEL_SCOPES.length);
  });
});
