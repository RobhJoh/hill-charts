// → and ← step the Genomgång (#97). Pure over a plain keydown shape so it can
// be tested without a DOM; the bar maps a real KeyboardEvent onto it.

export interface Tangent {
  key: string;
  defaultPrevented: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  shiftKey: boolean;
  /** The element the key went to, or null. */
  mål: { tagName: string; isContentEditable: boolean } | null;
}

export type Riktning = "nästa" | "föregående";

const SKRIVFÄLT = new Set(["INPUT", "TEXTAREA", "SELECT"]);

/**
 * Which way a keydown steps the Genomgång, or null when it doesn't: never when
 * something already handled the key (a focused Scope dot moving its Scope),
 * a modifier is held (the browser's own shortcuts), the key went to a field,
 * or a dialog or popover is `öppen`.
 */
export function stegFrånTangent(t: Tangent, öppen: boolean): Riktning | null {
  if (öppen || t.defaultPrevented) return null;
  if (t.altKey || t.ctrlKey || t.metaKey || t.shiftKey) return null;
  if (t.mål && (SKRIVFÄLT.has(t.mål.tagName.toUpperCase()) || t.mål.isContentEditable)) return null;
  if (t.key === "ArrowRight") return "nästa";
  if (t.key === "ArrowLeft") return "föregående";
  return null;
}
