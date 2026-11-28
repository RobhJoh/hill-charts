// Inställningar for all of Apogee: today only the Stilla-gräns (GLOSSARY.md).
import { STANDARD_STILLA_GRÄNS } from "../status.js";
import type { PersonId } from "../types.js";
import type { Kärna } from "./karna.js";

export type StillaGränsVy = {
  /** Days a Läge may stand still before its Scope is Stilla. */
  dagar: number;
  /** Who changed it last and when; null while it is the default. */
  ändrad: { vem: PersonId; tid: string } | null;
};

export function inställningar(k: Kärna) {
  const { storage } = k;
  return {
    async stillaGräns(): Promise<StillaGränsVy> {
      const sparad = (await storage.readInställningar()).stillaGräns;
      return sparad
        ? { dagar: sparad.dagar, ändrad: { vem: sparad.vem, tid: sparad.tid } }
        : { dagar: STANDARD_STILLA_GRÄNS, ändrad: null };
    },
  };
}
