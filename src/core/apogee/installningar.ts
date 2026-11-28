// Inställningar for all of Apogee: today only the Stilla-gräns (GLOSSARY.md).
import { DomainError } from "../errors.js";
import { STANDARD_STILLA_GRÄNS } from "../status.js";
import type { PersonId } from "../types.js";
import type { Kärna } from "./karna.js";

/** The Stilla-gräns may be set to whole days within this range. */
export const STILLA_GRÄNS_MIN = 1;
export const STILLA_GRÄNS_MAX = 90;

export type StillaGränsVy = {
  /** Days a Läge may stand still before its Scope is Stilla. */
  dagar: number;
  /** Who changed it last and when; null while it is the default. */
  ändrad: { vem: PersonId; tid: string } | null;
};

export function inställningar(k: Kärna) {
  const { storage, now, signatur } = k;

  async function stillaGräns(): Promise<StillaGränsVy> {
    const sparad = (await storage.readInställningar()).stillaGräns;
    return sparad
      ? { dagar: sparad.dagar, ändrad: { vem: sparad.vem, tid: sparad.tid } }
      : { dagar: STANDARD_STILLA_GRÄNS, ändrad: null };
  }

  return {
    stillaGräns,

    /** Sets the Stilla-gräns for all of Apogee: whole days 1–90, signed. No Historik. */
    async ändraStillaGräns(dagar: number, vem: PersonId | null): Promise<StillaGränsVy> {
      const signerad = await signatur(vem);
      if (!Number.isInteger(dagar) || dagar < STILLA_GRÄNS_MIN || dagar > STILLA_GRÄNS_MAX) {
        throw new DomainError("ogiltig", `Stilla-gränsen ska vara hela dagar, ${STILLA_GRÄNS_MIN}–${STILLA_GRÄNS_MAX}`);
      }
      const nuvarande = await storage.readInställningar();
      await storage.saveInställningar({ ...nuvarande, stillaGräns: { dagar, vem: signerad.id, tid: now().toISOString() } });
      return stillaGräns();
    },
  };
}
