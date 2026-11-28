// Genomgång: a fixed order through every Funktionsområde and Projekt, one
// step at a time, as in the weekly review (GLOSSARY.md). Nothing is stored:
// the order is derived from the structure and each Projekt's Historik.
import { avslutadTid, DYGN_MS, projektStatus } from "../status.js";
import { nuvarande } from "../diagram.js";
import type { FunktionsområdeId, Projekt, ProjektId } from "../types.js";
import type { Kärna } from "./karna.js";
import { efterNamn } from "./vyer.js";
import { DomainError } from "../errors.js";

/** Where in the Genomgång: a Funktionsområde's page, a Projekt's page, or Utan funktionsområde. */
export type GenomgångPlats =
  | { typ: "funktionsområde"; id: FunktionsområdeId }
  | { typ: "projekt"; id: ProjektId }
  | { typ: "utan-funktionsområde" };

/** One step of the Genomgång: the page a Föregående or Nästa link leads to. */
export type GenomgångSteg = {
  typ: GenomgångPlats["typ"];
  /** Null for Utan funktionsområde. */
  id: string | null;
  namn: string;
  avslutat: boolean;
};

/** A place's neighbours and position in the Genomgång. */
export type GenomgångVy = {
  /** Null at the first step. */
  föregående: GenomgångSteg | null;
  /** Null at the last step. */
  nästa: GenomgångSteg | null;
  /** "3 av 17"; null when the place is outside the Genomgång. */
  position: { nummer: number; antal: number } | null;
  /** The namn of the Funktionsområde the place belongs to (its own for its own step), or "Utan funktionsområde". */
  grupp: string;
};

export const UTAN_FUNKTIONSOMRÅDE = "Utan funktionsområde";

/** How long something Avslutat stays in the Genomgång: the last week. */
const AVSLUTAT_KVAR_MS = 7 * DYGN_MS;

/**
 * A step in the full list, before what is not part of the Genomgång is left
 * out. `avslutad` is when it became Avslutat (null while not Avslutat).
 */
type Rad = GenomgångSteg & { grupp: string; avslutad: string | null; ingår: boolean };

/** The latest of some ISO times; null when there are none. */
const senast = (tider: (string | null)[]): string | null =>
  tider.reduce<string | null>((a, t) => (t !== null && (a === null || t > a) ? t : a), null);

/** Utan funktionsområde's step (#95) is left out when none of its Projekt remains. */
function utanKrävProjekt(rader: Rad[]): Rad[] {
  const kvar = rader.some((r) => r.typ === "projekt" && r.grupp === UTAN_FUNKTIONSOMRÅDE && r.ingår);
  return rader.map((r) => (r.typ === "utan-funktionsområde" ? { ...r, ingår: kvar } : r));
}

const TOM: Omit<GenomgångVy, "grupp"> = { föregående: null, nästa: null, position: null };

export function genomgång(k: Kärna) {
  const { storage, now, requireFunktionsområde, requireProjekt } = k;

  /** Not Avslutat, or Avslutat within the last 7 × 24 hours. */
  const ingår = (avslutad: string | null) =>
    avslutad === null || now().getTime() - Date.parse(avslutad) <= AVSLUTAT_KVAR_MS;

  async function projektRad(p: Projekt, grupp: string): Promise<Rad> {
    const logg = await storage.readHistorik(p.id);
    const lägen = Object.values(nuvarande(logg)).map((s) => s.läge);
    const avslutat = projektStatus(lägen) === "avslutat";
    const avslutad = avslutat ? avslutadTid(logg) : null;
    return { typ: "projekt", id: p.id, namn: p.namn, avslutat, grupp, avslutad, ingår: ingår(avslutad) };
  }

  /** A group's Projekt in Genomgång order: the not Avslutade first, then the Avslutade, each in name order. */
  async function projektRader(projekt: Projekt[], grupp: string): Promise<Rad[]> {
    const rader = await Promise.all([...projekt].sort(efterNamn).map((p) => projektRad(p, grupp)));
    return [...rader.filter((r) => !r.avslutat), ...rader.filter((r) => r.avslutat)];
  }

  /**
   * Every step, Borttagna left out: each Funktionsområde (name order) followed
   * by its Projekt, then Utan funktionsområde followed by its Projekt. The
   * Utan funktionsområde step is listed but not part of the Genomgång when
   * it has no Projekt, so its page still finds its neighbours.
   */
  async function fullLista(): Promise<Rad[]> {
    const [allaFo, allaProjekt] = await Promise.all([storage.listFunktionsområden(), storage.listProjekt()]);
    const projekt = allaProjekt.filter((p) => !p.borttagen);
    const rader: Rad[] = [];
    for (const fo of allaFo.filter((f) => !f.borttagen).sort(efterNamn)) {
      const egna = await projektRader(projekt.filter((p) => p.funktionsområdeId === fo.id), fo.namn);
      // Its status is Avslutat: it has Projekt and every one is Avslutat (status.ts).
      // It became Avslutat when the last of them did.
      const avslutat = egna.length > 0 && egna.every((p) => p.avslutat);
      const avslutad = avslutat ? senast(egna.map((p) => p.avslutad)) : null;
      const steg: Rad = {
        typ: "funktionsområde",
        id: fo.id,
        namn: fo.namn,
        avslutat,
        grupp: fo.namn,
        avslutad,
        ingår: ingår(avslutad),
      };
      // A Funktionsområde left out takes all its Projekt with it.
      rader.push(steg, ...egna.map((p) => (steg.ingår ? p : { ...p, ingår: false })));
    }
    const utan = await projektRader(projekt.filter((p) => p.funktionsområdeId === undefined), UTAN_FUNKTIONSOMRÅDE);
    const utanSteg: Rad = {
      typ: "utan-funktionsområde",
      id: null,
      namn: UTAN_FUNKTIONSOMRÅDE,
      avslutat: false,
      grupp: UTAN_FUNKTIONSOMRÅDE,
      avslutad: null,
      ingår: true,
    };
    rader.push(utanSteg, ...utan);
    return utanKrävProjekt(rader);
  }

  return {
    /**
     * The Genomgång at `plats`: its neighbouring steps, its position and its
     * group. A Borttaget place has no neighbours and no position. An unknown
     * id is the usual "finns-inte", and so is Utan funktionsområde when every
     * Projekt has a Funktionsområde (it has no page then).
     */
    async genomgång(plats: GenomgångPlats): Promise<GenomgångVy> {
      let id: string | null = null;
      if (plats.typ === "funktionsområde") {
        const fo = await requireFunktionsområde(plats.id);
        if (fo.borttagen) return { ...TOM, grupp: fo.namn };
        id = fo.id;
      } else if (plats.typ === "projekt") {
        const p = await requireProjekt(plats.id);
        if (p.borttagen) {
          const fo = p.funktionsområdeId === undefined ? null : await requireFunktionsområde(p.funktionsområdeId);
          return { ...TOM, grupp: fo?.namn ?? UTAN_FUNKTIONSOMRÅDE };
        }
        id = p.id;
      } else if (!(await storage.listProjekt()).some((p) => p.funktionsområdeId === undefined)) {
        throw new DomainError("finns-inte", "Alla Projekt har ett Funktionsområde");
      }
      const rader = await fullLista();
      const i = rader.findIndex((r) => r.typ === plats.typ && r.id === id);
      if (i === -1) return { ...TOM, grupp: UTAN_FUNKTIONSOMRÅDE };
      const steg = ({ typ, id, namn, avslutat }: Rad): GenomgångSteg => ({ typ, id, namn, avslutat });
      const före = rader.slice(0, i).findLast((r) => r.ingår);
      const efter = rader.slice(i + 1).find((r) => r.ingår);
      const ingående = rader.filter((r) => r.ingår);
      const rad = rader[i]!;
      return {
        föregående: före ? steg(före) : null,
        nästa: efter ? steg(efter) : null,
        position: rad.ingår ? { nummer: ingående.indexOf(rad) + 1, antal: ingående.length } : null,
        grupp: rad.grupp,
      };
    },
  };
}
