// The Genomgång bar's pure parts: where each kind of place lives (its API
// resource and its page), and the place and counter it shows ("Ekonomi · 3 av 17").
import type { GenomgångPlats, GenomgångSteg, GenomgångVy } from "../../core/index.js";
import { funktionsområdeHref, projektHref, UTAN_FUNKTIONSOMRÅDE_HREF } from "./links.js";

const enc = encodeURIComponent;

/** The one mapping from a place's typ to its API resource and its page's canonical URL. */
function vägar(plats: GenomgångPlats): { resurs: string; href: (namn: string) => string } {
  switch (plats.typ) {
    case "funktionsområde":
      return { resurs: `/funktionsomraden/${enc(plats.id)}`, href: (namn) => funktionsområdeHref({ id: plats.id, namn }) };
    case "projekt":
      return { resurs: `/projekt/${enc(plats.id)}`, href: (namn) => projektHref({ id: plats.id, namn }) };
    case "utan-funktionsområde":
      return { resurs: "/utan-funktionsomrade", href: () => UTAN_FUNKTIONSOMRÅDE_HREF };
  }
}

/** The API path (under /api) of the Genomgång at a place. */
export const genomgångApiPath = (plats: GenomgångPlats): string => `${vägar(plats).resurs}/genomgang`;

/** The canonical URL of the page a step leads to. */
export const stegHref = (steg: GenomgångSteg): string => vägar(steg).href(steg.namn);

/** The place and counter; the counter is left out when the place is outside the Genomgång. */
export function platsText({ grupp, position }: Pick<GenomgångVy, "grupp" | "position">): string {
  return position ? `${grupp} · ${position.nummer} av ${position.antal}` : grupp;
}
