// The read models the core returns, and the pure functions that build them
// from stored records and a Projekt's Historik.
import { nuvarande, senastFlyttad } from "../diagram.js";
import { nedräkning, nästaMilstolpe, ärÖverTid, type Nedräkning, type NästaMilstolpe } from "../datum.js";
import { avslutadTid, dagarSedan, projektFält, projektStatus, ärStilla, type Status } from "../status.js";
import type {
  Borttagen,
  Datum,
  FunktionsområdeId,
  MilstolpeId,
  Person,
  PersonId,
  Projekt,
  ProjektFält,
  ProjektId,
  ScopeId,
  Tidsplan,
  Uppdatering,
} from "../types.js";

/** Dates and time pressure against today (see datum.ts). */
export type TidVy = {
  tidsplan: Tidsplan;
  /** Null when there is no Slutdatum and it is not Avslutat. */
  nedräkning: Nedräkning | null;
  nästaMilstolpe: NästaMilstolpe | null;
  överTid: boolean;
};

/** A Projekt in a list: a mini sky chart with its status. */
export type ProjektRad = {
  id: ProjektId;
  namn: string;
  /** Derived from the Scopes' Läge alone (status.ts). */
  status: Status;
  /** Notion-status, exactly as in Notion; null when empty. Shown beside `status`, never derived from it. */
  notionStatus: string | null;
  avslutat: boolean;
  /** When it last became Avslutat (ISO time); null while it is not. */
  avslutad: string | null;
  nedräkning: Nedräkning | null;
  nästaMilstolpe: NästaMilstolpe | null;
  överTid: boolean;
  /** Number of Stilla Scopes. */
  stilla: number;
  /** The mini chart's dots, highest Läge first. */
  scopes: { läge: number; stilla: boolean }[];
};
export type FunktionsområdeVy = {
  id: FunktionsområdeId;
  namn: string;
  /** Its page in Notion, where its namn and dates are changed ("Ändra i Notion"); null if none. */
  notionUrl: string | null;
  /** Its Funktionsansvarig, from Notion; null when empty there. */
  funktionsansvarig: PersonVy | null;
  /** When the sync took it away; null while it is shown. */
  borttagen: BorttagenVy | null;
  /** Derived from its Projekt that are not Borttagna (status.ts). */
  status: Status;
  /** Notion-status, exactly as in Notion; null when empty. Shown beside `status`, never derived from it. */
  notionStatus: string | null;
  /** Stilla Scopes across its Projekt. */
  stilla: number;
  /** Its Projekt that are not Borttagna. */
  projekt: ProjektRad[];
  /** Its Borttagna Projekt ("Borttagna Projekt"), newest first. */
  borttagnaProjekt: BorttagetProjekt[];
} & TidVy;
/** When the Notion sync took something away. */
export type BorttagenVy = { tid: string };
/** A row in "Borttagna Projekt". */
export type BorttagetProjekt = { id: ProjektId; namn: string; borttagen: BorttagenVy };
export type Översikt = FunktionsområdeVy[];
/**
 * Utan funktionsområde: the Projekt that belong to no Funktionsområde.
 * Not a Funktionsområde: no dates, status or Över tid of its own.
 */
export type UtanFunktionsområdeVy = {
  /** The shown ones (not Borttagna), in name order. */
  projekt: ProjektRad[];
  /** The Borttagna ones ("Borttagna Projekt"), newest first. */
  borttagnaProjekt: BorttagetProjekt[];
};
export type ProjektVy = {
  id: ProjektId;
  namn: string;
  /** Its page in Notion, where its namn, Funktionsområde and dates are changed; null if none. */
  notionUrl: string | null;
  /** Notion-status, exactly as in Notion; null when empty. Shown beside `status`, never derived from it. */
  notionStatus: string | null;
  /** Its Funktionsområde; null when it has none (Utan funktionsområde). */
  funktionsområde: { id: FunktionsområdeId; namn: string } | null;
  /** Its Projektledare, from Notion; null when empty there. The suggested Ägare of a new Scope. */
  projektledare: PersonVy | null;
  /** When the sync took it away; null while shown. */
  borttagen: BorttagenVy | null;
  /** Quiet warnings such as "slutar efter Funktionsområdet"; never block saving. */
  datumVarningar: string[];
  /** When it last became Avslutat (ISO time); null while it is not. */
  avslutad: string | null;
} & DiagramVy &
  TidVy;

/** A Projekt's Hill chart and derived status. */
export type DiagramVy = {
  /** The Hill chart: current Scopes, highest Läge first. */
  scopes: ScopeVy[];
  /** Derived from the Scopes' Läge alone (status.ts). */
  status: Status;
  /** Status is Avslutat: it has Scopes and every one is at Läge 100. */
  avslutat: boolean;
};

/** A Scope as shown on the Hill chart and in the Scope index. */
export type ScopeVy = {
  id: ScopeId;
  namn: string;
  läge: number;
  /** The Ägare; `aktiv: false` is shown as "(inaktiv)". */
  ägare: PersonVy;
  /** ISO time its Läge last changed (or it was added). Drives star size. */
  flyttad: string;
  /** Whole days since its Läge last changed ("Ingen rörelse på N dagar"). */
  stillaDagar: number;
  /** Stilla: no Läge change for more than 14 days (never at Läge 100 or in an Avslutat Projekt). */
  stilla: boolean;
};

/**
 * Visa in the Historik: the chart and status at a point, and the Scopes that
 * differ from now (incl. added/removed since).
 */
export type Förhandsvisning = DiagramVy &
  TidVy & {
    /** Scopes that differ from now (incl. added/removed since). */
    skiljer: ScopeId[];
    /** Projekt-level fields (Avslutat mark, dates, Milstolpar) that differ from now. */
    fältSkiljer: (keyof ProjektFält)[];
    /** Milstolpar added, removed, renamed or moved since. */
    milstolparSkiljer: MilstolpeId[];
    /** Chart, Avslutat mark, dates and Milstolpar all as now: Återställ hit would change nothing. */
    sammaSomNu: boolean;
  };

export type PersonVy = { id: PersonId; namn: string; aktiv: boolean };

/** A Projekt in a Stjärnkarta's key: its countdown and that Person's Scopes in it. */
export type StjärnkartaProjekt = {
  id: ProjektId;
  namn: string;
  avslutat: boolean;
  nedräkning: Nedräkning | null;
  nästaMilstolpe: NästaMilstolpe | null;
  överTid: boolean;
  /** The Person's Scopes, highest Läge first. */
  scopes: ScopeVy[];
};

/** A Person's load, counted over Pågående Projekt only (except `avslutade`). */
export type PersonRäkning = {
  /** Scopes they own in Pågående Projekt. */
  scopes: number;
  /** Pågående Projekt in which they own a Scope. */
  projekt: number;
  /** Their Stilla Scopes (more than 14 days without movement). */
  stilla: number;
  /** Avslutade Projekt in which they own a Scope. */
  avslutade: number;
};

/** Everything one Person owns, in one sky. Borttagna Projekt are never included. */
export type StjärnkartaVy = {
  person: PersonVy;
  /** Pågående Projekt first, then Avslutade; each in name order. */
  projekt: StjärnkartaProjekt[];
  räkning: PersonRäkning;
};

/** A Person in the Personer index: load and a strip of Läge dots. */
export type PersonRad = PersonVy & {
  räkning: PersonRäkning;
  /** Their Scopes in Pågående Projekt, highest Läge first. */
  lägen: { läge: number; stilla: boolean }[];
};

/** Swedish and numeric name order: å, ä, ö last, case ignored, "Projekt 2" before "Projekt 10". */
export const svenskOrdning = new Intl.Collator("sv", { numeric: true });
export const efterNamn = (a: { namn: string }, b: { namn: string }) => svenskOrdning.compare(a.namn, b.namn);

export const personVy = ({ id, namn, aktiv }: Person): PersonVy => ({ id, namn, aktiv });

/** The Person with that id as shown; one no longer known is "Okänd". */
export const ägareVy = (personer: Person[], id: PersonId): PersonVy => {
  const p = personer.find((x) => x.id === id);
  return p ? personVy(p) : { id, namn: "Okänd", aktiv: false };
};

export const borttagenVy = (b: Borttagen): BorttagenVy => ({ tid: b.tid });

export function tidVy(tidsplan: Tidsplan, avslutat: boolean, idag: Datum): TidVy {
  return {
    tidsplan,
    nedräkning: nedräkning(tidsplan, avslutat, idag),
    nästaMilstolpe: avslutat ? null : nästaMilstolpe(tidsplan.milstolpar, idag),
    överTid: ärÖverTid(tidsplan.slutdatum, avslutat, idag),
  };
}

/** A Projekt's dates (kept on the Projekt), Milstolpar (from its Historik) and countdown. */
export function projektTidVy(p: Projekt, logg: Uppdatering[], avslutat: boolean, idag: Datum): TidVy {
  const { milstolpar } = projektFält(logg);
  return tidVy({ startdatum: p.startdatum ?? null, slutdatum: p.slutdatum ?? null, milstolpar }, avslutat, idag);
}

/** A Projekt's status from its Historik, and when it last became Avslutat. */
export type ProjektAvslutning = Pick<DiagramVy, "status" | "avslutat"> & {
  /** ISO time it last became Avslutat; null while it is not. */
  avslutad: string | null;
};

/** The one place a Projekt's status, Avslutat and Avslutat time are read from its Historik. */
export function projektAvslutning(logg: readonly Uppdatering[]): ProjektAvslutning {
  const status = projektStatus(Object.values(nuvarande(logg)).map((s) => s.läge));
  return { status, avslutat: status === "avslutat", avslutad: avslutadTid(logg) };
}

/** A Projekt's Hill chart and status from its Historik, against `nu` and the Stilla-gräns in days. */
export function diagramVy(logg: Uppdatering[], personer: Person[], nu: Date, stillaGräns: number): DiagramVy {
  const flyttad = senastFlyttad(logg);
  const diagram = Object.entries(nuvarande(logg));
  const { status, avslutat } = projektAvslutning(logg);
  const scopes = diagram
    .map(([scopeId, s]): ScopeVy => ({
      id: scopeId,
      namn: s.namn,
      läge: s.läge,
      ägare: ägareVy(personer, s.ägare),
      flyttad: flyttad[scopeId]!,
      stillaDagar: dagarSedan(flyttad[scopeId]!, nu),
      stilla: ärStilla(flyttad[scopeId]!, nu, s.läge, avslutat, stillaGräns),
    }))
    .sort((a, b) => b.läge - a.läge || efterNamn(a, b));
  return { scopes, status, avslutat };
}
