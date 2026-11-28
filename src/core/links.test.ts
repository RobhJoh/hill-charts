import { describe, expect, it } from "vitest";
import { ANKARE, ankareFrånHash, hjälpHref } from "./links.js";

describe("the help page's section anchors", () => {
  it("names every section, so the table of contents can link to each", () => {
    expect(ANKARE).toEqual({
      middagen: "middagen",
      läsaDiagrammet: "las-diagrammet",
      väljaLäge: "valja-lage",
      stilla: "stilla",
      ordnaScopes: "ordna-scopes",
      redigera: "redigera",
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

describe("the anchor a URL's hash names", () => {
  it("is the hash without its #", () => {
    expect(ankareFrånHash("#las-diagrammet")).toBe("las-diagrammet");
  });

  it("is decoded", () => {
    expect(ankareFrånHash("#l%C3%A4ge")).toBe("läge");
  });

  it("is the raw text when it cannot be decoded", () => {
    expect(ankareFrånHash("#%E0")).toBe("%E0");
  });

  it("is missing when there is no hash", () => {
    expect(ankareFrånHash("")).toBeNull();
    expect(ankareFrånHash("#")).toBeNull();
  });
});
