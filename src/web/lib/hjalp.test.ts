import { describe, expect, it } from "vitest";
import { STANDARD_STILLA_GRÄNS } from "../../core/index.js";
import { KRÖNET } from "./hill.js";
import { exempelScopes, MIDDAGEN, middagScope, stega } from "./hjalp.js";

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

describe("Middagen on the Hill chart", () => {
  const nu = new Date("2026-11-28T12:00:00Z");

  it("is one Scope at the stage's Läge, just moved and never Stilla", () => {
    const scope = middagScope(MIDDAGEN[2]!.läge, nu);
    expect(scope).toMatchObject({ namn: "Middagen", läge: 50, stillaDagar: 0, stilla: false });
    expect(scope.flyttad).toBe("2026-11-28T12:00:00.000Z");
  });

  it("is owned by a role, not a person, like the other example Scopes", () => {
    const ägare = middagScope(0, nu).ägare;
    expect(ägare.namn).toBe("Värden");
    expect(ägare.id).toBe(exempelScopes(nu, STANDARD_STILLA_GRÄNS)[0]!.ägare.id);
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

describe("the example Scopes for Läsa diagrammet", () => {
  const EXEMPEL_SCOPES = exempelScopes(new Date("2026-11-28T12:00:00Z"), STANDARD_STILLA_GRÄNS);

  it("stand on both Utforskar and Genomför", () => {
    expect(EXEMPEL_SCOPES.some((s) => s.läge < KRÖNET)).toBe(true);
    expect(EXEMPEL_SCOPES.some((s) => s.läge > KRÖNET)).toBe(true);
  });

  it("include exactly one Stilla, unmoved for more than the default Stilla-gräns", () => {
    const stilla = EXEMPEL_SCOPES.filter((s) => s.stilla);
    expect(stilla).toHaveLength(1);
    expect(stilla[0]!.stillaDagar).toBeGreaterThan(STANDARD_STILLA_GRÄNS);
    for (const s of EXEMPEL_SCOPES.filter((s) => !s.stilla)) expect(s.stillaDagar).toBeLessThanOrEqual(STANDARD_STILLA_GRÄNS);
  });

  it("have unique ids and names", () => {
    expect(new Set(EXEMPEL_SCOPES.map((s) => s.id)).size).toBe(EXEMPEL_SCOPES.length);
    expect(new Set(EXEMPEL_SCOPES.map((s) => s.namn)).size).toBe(EXEMPEL_SCOPES.length);
  });
});
