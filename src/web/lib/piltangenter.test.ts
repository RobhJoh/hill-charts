import { describe, expect, it } from "vitest";
import { stegFrånTangent, type Tangent } from "./piltangenter.js";

const tangent = (ändring: Partial<Tangent> = {}): Tangent => ({
  key: "ArrowRight",
  defaultPrevented: false,
  altKey: false,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  mål: { tagName: "BODY", isContentEditable: false },
  ...ändring,
});

describe("stepping the Genomgång with the arrow keys (#97)", () => {
  it("goes to Nästa on → and to Föregående on ←", () => {
    expect(stegFrånTangent(tangent({ key: "ArrowRight" }), false)).toBe("nästa");
    expect(stegFrånTangent(tangent({ key: "ArrowLeft" }), false)).toBe("föregående");
  });

  it("leaves other keys alone", () => {
    for (const key of ["ArrowUp", "ArrowDown", "Enter", "a", " "]) {
      expect(stegFrånTangent(tangent({ key }), false)).toBeNull();
    }
  });

  it("doesn't step when the key was already handled, as by a focused Scope dot moving its Scope", () => {
    expect(stegFrånTangent(tangent({ defaultPrevented: true }), false)).toBeNull();
  });

  it("leaves the browser's own shortcuts alone when any modifier is held, such as ⌘←", () => {
    for (const modifier of ["altKey", "ctrlKey", "metaKey", "shiftKey"] as const) {
      expect(stegFrånTangent(tangent({ key: "ArrowLeft", [modifier]: true }), false)).toBeNull();
    }
  });

  it("lets the arrow keys move the cursor while typing in a field", () => {
    for (const tagName of ["INPUT", "TEXTAREA", "SELECT"]) {
      expect(stegFrånTangent(tangent({ mål: { tagName, isContentEditable: false } }), false)).toBeNull();
    }
    expect(stegFrånTangent(tangent({ mål: { tagName: "DIV", isContentEditable: true } }), false)).toBeNull();
  });

  it("steps from a focused link or button, or with nothing focused", () => {
    expect(stegFrånTangent(tangent({ mål: { tagName: "A", isContentEditable: false } }), false)).toBe("nästa");
    expect(stegFrånTangent(tangent({ mål: { tagName: "BUTTON", isContentEditable: false } }), false)).toBe("nästa");
    expect(stegFrånTangent(tangent({ mål: null }), false)).toBe("nästa");
  });

  it("doesn't step while a dialog or popover is open", () => {
    expect(stegFrånTangent(tangent({ key: "ArrowRight" }), true)).toBeNull();
    expect(stegFrånTangent(tangent({ key: "ArrowLeft" }), true)).toBeNull();
  });
});
