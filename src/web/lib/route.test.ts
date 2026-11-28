import { describe, expect, it } from "vitest";
import { parse } from "./route.js";

describe("the client routes", () => {
  it("finds each page from its path; only the id in a slug counts", () => {
    expect(parse("/")).toEqual({ sida: "start" });
    expect(parse("/f/f1-ekonomi")).toEqual({ sida: "funktionsområde", id: "f1" });
    expect(parse("/p/p1-kassan")).toEqual({ sida: "projekt", id: "p1" });
    expect(parse("/p/p1-kassan/embed")).toEqual({ sida: "embed", id: "p1" });
    expect(parse("/person/a1-anna")).toEqual({ sida: "person", id: "a1" });
    expect(parse("/mina")).toEqual({ sida: "mina" });
    expect(parse("/hjalp")).toEqual({ sida: "hjälp" });
    expect(parse("/installningar")).toEqual({ sida: "personer" });
    expect(parse("/installningar/personer")).toEqual({ sida: "personer" });
    expect(parse("/installningar/stilla")).toEqual({ sida: "stilla" });
  });

  it("finds the Utan funktionsområde page (#95), also with a trailing slash", () => {
    expect(parse("/utan-funktionsomrade")).toEqual({ sida: "utan-funktionsområde" });
    expect(parse("/utan-funktionsomrade/")).toEqual({ sida: "utan-funktionsområde" });
  });

  it("is Saknas for any other path", () => {
    expect(parse("/utan-funktionsomrade/x")).toEqual({ sida: "saknas" });
    expect(parse("/p")).toEqual({ sida: "saknas" });
    expect(parse("/p/p1-kassan/annat")).toEqual({ sida: "saknas" });
    expect(parse("/installningar/annat")).toEqual({ sida: "saknas" });
    expect(parse("/okand")).toEqual({ sida: "saknas" });
  });
});
