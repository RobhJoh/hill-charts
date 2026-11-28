// The Genomgång bar's pure parts: where a step's link leads, and the place
// and counter it shows ("Ekonomi · 3 av 17").
import type { GenomgångSteg, GenomgångVy } from "../../core/index.js";
import { funktionsområdeHref, projektHref, UTAN_FUNKTIONSOMRÅDE_HREF } from "./links.js";

/** The canonical URL of the page a step leads to. */
export function stegHref(steg: GenomgångSteg): string {
  switch (steg.typ) {
    case "funktionsområde":
      return funktionsområdeHref({ id: steg.id!, namn: steg.namn });
    case "projekt":
      return projektHref({ id: steg.id!, namn: steg.namn });
    case "utan-funktionsområde":
      return UTAN_FUNKTIONSOMRÅDE_HREF;
  }
}

/** The place and counter; the counter is left out when the place is outside the Genomgång. */
export function platsText({ grupp, position }: Pick<GenomgångVy, "grupp" | "position">): string {
  return position ? `${grupp} · ${position.nummer} av ${position.antal}` : grupp;
}
