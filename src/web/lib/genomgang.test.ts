import { describe, expect, it } from "vitest";
import { platsText, stegHref } from "./genomgang.js";

describe("the Genomgång bar (#94)", () => {
  it("links each step to its page's canonical URL", () => {
    expect(stegHref({ typ: "funktionsområde", id: "f1", namn: "Ekonomi", avslutat: false })).toBe("/f/f1-ekonomi");
    expect(stegHref({ typ: "projekt", id: "p1", namn: "Kassan", avslutat: true })).toBe("/p/p1-kassan");
  });

  it("names the place and counter, or only the place when it is outside the Genomgång", () => {
    expect(platsText({ grupp: "Ekonomi", position: { nummer: 3, antal: 17 } })).toBe("Ekonomi · 3 av 17");
    expect(platsText({ grupp: "Ekonomi", position: null })).toBe("Ekonomi");
  });
});
