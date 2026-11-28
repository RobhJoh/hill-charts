import { describe, expect, it } from "vitest";
import { scopeÄndringar } from "./rorelse.js";

describe("scopeÄndringar", () => {
  const före = [
    { id: "a", läge: 10 },
    { id: "b", läge: 50 },
  ];

  it("reports nothing on the first load", () => {
    expect(scopeÄndringar(undefined, före)).toEqual({ rörda: [], nya: [] });
  });

  it("finds Scopes moved by someone else, and new Scopes", () => {
    const efter = [
      { id: "a", läge: 30 },
      { id: "b", läge: 50 },
      { id: "c", läge: 0 },
    ];
    expect(scopeÄndringar(före, efter)).toEqual({ rörda: ["a"], nya: ["c"] });
  });

  it("leaves out the page's own drag", () => {
    const efter = [
      { id: "a", läge: 30 },
      { id: "b", läge: 60 },
    ];
    expect(scopeÄndringar(före, efter, "a")).toEqual({ rörda: ["b"], nya: [] });
  });
});
