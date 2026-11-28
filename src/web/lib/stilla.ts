// Stilla (GLOSSARY.md): the one word and its explanation, used the same way on
// every page, and the overview's summary of what needs attention.
import type { Översikt, ProjektRad, UtanFunktionsområdeVy } from "../../core/index.js";

/** The title and screen reader text of every stilla count, for a Stilla-gräns of `dagar`. */
export const stillaFörklaring = (dagar: number): string =>
  `Ingen rörelse på över ${dagar === 1 ? "1 dag" : `${dagar} dagar`}`;

/** One Scope's stillness, short: "stilla i 21 d". */
export const stillaI = (dagar: number): string => `stilla i ${dagar} d`;

export type SamladStatus = {
  /** Projekt whose status is Pågående (Inte påbörjat ones are not counted). */
  pågående: number;
  /** Stilla Scopes across all Projekt that are not Avslutat. */
  stilla: number;
  /** Projekt not Avslutat that are Över tid. */
  överTid: number;
  /** The Projekt with stilla Scopes, in overview order. */
  stillaProjekt: ProjektRad[];
  /** The Projekt Över tid, in overview order. */
  överTidProjekt: ProjektRad[];
};

/**
 * The overview's one-line status: "5 pågående · 3 stilla · 1 över tid",
 * across the Funktionsområden and then the Projekt Utan funktionsområde.
 */
export function samladStatus(översikt: Översikt, utan: UtanFunktionsområdeVy | null = null): SamladStatus {
  const allaProjekt = [...översikt.flatMap((fo) => fo.projekt), ...(utan?.projekt ?? [])];
  const ejAvslutade = allaProjekt.filter((p) => !p.avslutat);
  const stillaProjekt = ejAvslutade.filter((p) => p.stilla > 0);
  const överTidProjekt = ejAvslutade.filter((p) => p.överTid);
  return {
    pågående: ejAvslutade.filter((p) => p.status === "pågående").length,
    stilla: stillaProjekt.reduce((n, p) => n + p.stilla, 0),
    överTid: överTidProjekt.length,
    stillaProjekt,
    överTidProjekt,
  };
}
