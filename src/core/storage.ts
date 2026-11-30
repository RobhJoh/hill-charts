import type { Funktionsområde, Inställningar, Person, PersonHändelse, Projekt, ProjektId, SynkStatus, Uppdatering } from "./types.js";

/**
 * The domain-level storage interface (ADR 0001). The core reaches storage only
 * through this; it never assumes files. Every method returns copies: mutating
 * a returned value never changes what is stored.
 */
export interface Storage {
  /** All Funktionsområden, in no particular order. */
  listFunktionsområden(): Promise<Funktionsområde[]>;
  /** Replaces the whole set of Funktionsområden. */
  saveFunktionsområden(all: Funktionsområde[]): Promise<void>;

  /** All Personer, active and inaktiva, in no particular order. */
  listPersoner(): Promise<Person[]>;
  /** Replaces the whole set of Personer. */
  savePersoner(all: Person[]): Promise<void>;
  /** Appends one change to the Personer-historik. */
  appendPersonHändelse(händelse: PersonHändelse): Promise<void>;
  /** The Personer-historik, oldest first. */
  readPersonerHistorik(): Promise<PersonHändelse[]>;

  /** The settings for all of Apogee; empty when none have been saved. */
  readInställningar(): Promise<Inställningar>;
  /** Replaces the settings. */
  saveInställningar(inställningar: Inställningar): Promise<void>;

  /** The Notion sync status; undefined before the first sync. */
  readSynkStatus(): Promise<SynkStatus | undefined>;
  /** Replaces the Notion sync status. */
  saveSynkStatus(status: SynkStatus): Promise<void>;

  /** All Projekt, in no particular order. */
  listProjekt(): Promise<Projekt[]>;
  getProjekt(id: ProjektId): Promise<Projekt | undefined>;
  /** Creates or replaces one Projekt. */
  saveProjekt(projekt: Projekt): Promise<void>;

  /** Radera: erases a Projekt and its Historik for good. Nothing happens if it does not exist. */
  eraseProjekt(id: ProjektId): Promise<void>;

  /** Appends one Uppdatering to a Projekt's Historik. */
  appendUppdatering(projektId: ProjektId, uppdatering: Uppdatering): Promise<void>;
  /** A Projekt's Historik, oldest first; empty if it has none. */
  readHistorik(projektId: ProjektId): Promise<Uppdatering[]>;
}
