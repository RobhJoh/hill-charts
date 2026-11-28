// Stable, readable URLs (#40): /f/<id>-<namn>, /p/<id>-<namn>, /person/<id>-<namn>.
// Only the id counts; ids never contain "-" (see ids.ts), so the id is
// everything before the first "-". The server redirects any other slug to the
// canonical URL these functions build, and the SPA links only to them.

export function slug(namn: string): string {
  return namn
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const withSlug = (id: string, namn: string) => {
  const s = slug(namn);
  return s ? `${id}-${s}` : id;
};

type Namngiven = { id: string; namn: string };

export const funktionsområdeHref = (fo: Namngiven) => `/f/${withSlug(fo.id, fo.namn)}`;
export const projektHref = (p: Namngiven) => `/p/${withSlug(p.id, p.namn)}`;
export const personHref = (p: Namngiven) => `/person/${withSlug(p.id, p.namn)}`;

/** The id in a path segment like `<id>-<namn>`; the name part is ignored. */
export function idFrånSegment(segment: string): string {
  let decoded: string;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    decoded = segment;
  }
  return decoded.split("-")[0] ?? "";
}

/** The name of the group of Projekt with no Funktionsområde, as pages and the Genomgång show it. */
export const UTAN_FUNKTIONSOMRÅDE = "Utan funktionsområde";

/** The Utan funktionsområde page's path (#95). */
export const UTAN_FUNKTIONSOMRÅDE_HREF = "/utan-funktionsomrade";

/** A path's non-empty segments are the Utan funktionsområde page's. */
export const ärUtanFunktionsområde = (delar: readonly string[]): boolean =>
  delar.length === 1 && "/" + delar[0] === UTAN_FUNKTIONSOMRÅDE_HREF;

/** The help page's path (an SPA route; the server serves the app there). */
export const HJÄLP = "/hjalp";

/** The section anchors on the help page, shared by the page and every link into it. */
export const ANKARE = {
  middagen: "middagen",
  läsaDiagrammet: "las-diagrammet",
  väljaLäge: "valja-lage",
  stilla: "stilla",
  ordnaScopes: "ordna-scopes",
  redigera: "redigera",
  såAnvänderViDen: "sa-anvander-vi-den",
} as const;

export type Ankare = (typeof ANKARE)[keyof typeof ANKARE];

/** A link to the help page, at a section when one is given. */
export const hjälpHref = (ankare?: Ankare): string => (ankare ? `${HJÄLP}#${ankare}` : HJÄLP);

/** The element id a URL's hash (`location.hash`, with its "#") names, decoded; null when there is none. */
export function ankareFrånHash(hash: string): string | null {
  const rå = hash.replace(/^#/, "");
  if (!rå) return null;
  try {
    return decodeURIComponent(rå);
  } catch {
    return rå;
  }
}
