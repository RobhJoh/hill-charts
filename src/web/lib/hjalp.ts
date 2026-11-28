// The help page's content that is not prose: the dinner example stepped
// through on the Hill chart and the example Scopes for Läsa diagrammet. Plain
// TypeScript, no Svelte and no DOM. The section anchors and hjälpHref are
// links, so they live with the other links (core/links.ts).
import { DYGN_MS, ärStilla, type ScopeVy } from "../../core/index.js";
import { KRÖNET } from "./hill.js";

/** Shape Up chapter 13, *Show Progress*, and the anchors of its sections. */
export const SHAPE_UP = "https://basecamp.com/shapeup/3.4-chapter-13";
export const SHAPE_UP_AVSNITT = {
  uppgifterSomInteFinns: "the-tasks-that-arent-there",
  uppskattningar: "estimates-dont-show-uncertainty",
  enKulle: "work-is-like-a-hill",
  scopesPåKullen: "scopes-on-the-hill",
  statusUtanAttFråga: "status-without-asking",
  ingenSägerJagVetInte: "nobody-says-i-dont-know",
  delaOmScopes: "prompts-to-refactor-the-scopes",
  byggDigUppför: "build-your-way-uphill",
  rättOrdning: "solve-in-the-right-sequence",
} as const;

/** A link to a section of Shape Up chapter 13, or to the chapter. */
export const shapeUpHref = (avsnitt?: (typeof SHAPE_UP_AVSNITT)[keyof typeof SHAPE_UP_AVSNITT]): string =>
  avsnitt ? `${SHAPE_UP}#${avsnitt}` : SHAPE_UP;

/** One stage of the dinner example: where its dot stands and why. */
export type MiddagSteg = {
  /** The dot's Läge, 0–100. */
  läge: number;
  /** One line: what was figured out or done to get here. */
  text: string;
};

/** Shape Up's dinner-party example, in our own words: six stages up Utforskar and down Genomför. */
export const MIDDAGEN: readonly MiddagSteg[] = [
  { läge: 0, text: "Datumet är bestämt, men du har ingen aning om vad du ska laga." },
  { läge: 25, text: "Två gäster äter inte kött. Du lutar åt ett vegetariskt kök, men har inte valt rätt." },
  {
    läge: KRÖNET,
    text: "Du har hittat ett recept och skrivit inköpslistan. Inget är oklart längre: du ser allt som återstår.",
  },
  { läge: 70, text: "Dagen före handlar du allt som står på listan." },
  { läge: 88, text: "Du förbereder och lagar maten." },
  { läge: 100, text: "Middagen är äten och disken är klar." },
];

export type Riktning = "föregående" | "nästa";

/** The stage after a step from `index`: one at a time, held at the first and last stage. */
export function stega(index: number, riktning: Riktning): number {
  const nytt = index + (riktning === "nästa" ? 1 : -1);
  return Math.min(MIDDAGEN.length - 1, Math.max(0, nytt));
}

/** Invented Scopes for the Läsa diagrammet example: Läge and days since it last moved. */
const EXEMPEL: readonly { id: string; namn: string; läge: number; stillaDagar: number }[] = [
  { id: "exempel-inloggning", namn: "Inloggning", läge: 18, stillaDagar: 2 },
  { id: "exempel-import", namn: "Import av gamla data", läge: 38, stillaDagar: 21 },
  { id: "exempel-sok", namn: "Sökning", läge: 64, stillaDagar: 0 },
  { id: "exempel-rapport", namn: "Månadsrapport", läge: 86, stillaDagar: 5 },
];

/** An example Scope's Ägare: a role, never a person. */
const exempelÄgare = (namn: string): ScopeVy["ägare"] => ({ id: "exempel", namn, aktiv: true });

/** The dinner as one Scope on the chart at a stage's Läge, just moved. */
export const middagScope = (läge: number, nu: Date): ScopeVy => ({
  id: "middagen",
  namn: "Middagen",
  läge,
  ägare: exempelÄgare("Värden"),
  flyttad: nu.toISOString(),
  stillaDagar: 0,
  stilla: false,
});

/**
 * The invented Scopes on the Läsa diagrammet example chart, as of `nu`: on both
 * halves of the hill, one of them Stilla by the core's own rule. Always shown
 * labelled as an example.
 */
export const exempelScopes = (nu: Date, stillaGräns: number): ScopeVy[] =>
  EXEMPEL.map((s) => {
    const flyttad = new Date(nu.getTime() - s.stillaDagar * DYGN_MS).toISOString();
    return { ...s, ägare: exempelÄgare("Exempel"), flyttad, stilla: ärStilla(flyttad, nu, s.läge, false, stillaGräns) };
  });
