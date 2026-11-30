// Format versions of stored documents (ADR 0001), shared by every adapter
// that stores documents: each carries `formatVersion` and is upgraded on read.
// Web standards only, so it also runs on Cloudflare.
import type { Funktionsområde, Inställningar, Person, Projekt, SynkStatus, Uppdatering } from "../core/types.js";

/** The format version written by this code. */
export const FORMAT_VERSION = 2;

/*
 * Upgrading on read: each document kind has one step per older version,
 * taking a document of version N to N + 1. Version 0 is the unversioned shape
 * from before format versions existed: the bare value, with no envelope.
 */
type Doc = Record<string, unknown>;

function upgrade(raw: unknown, steps: Record<number, (doc: unknown) => Doc>): Doc {
  let doc = raw;
  let version = versionOf(doc);
  if (version > FORMAT_VERSION) {
    throw new Error(
      `Data has format version ${version}, newer than this Apogee understands (${FORMAT_VERSION})`,
    );
  }
  while (version < FORMAT_VERSION) {
    const step = steps[version];
    if (!step) throw new Error(`No upgrade from format version ${version}`);
    doc = step(doc);
    version = versionOf(doc);
  }
  return doc as Doc;
}

/**
 * Version 1 → 2, for a document holding `nyckel` (a list or one record):
 * - A Projekt keeps its own Startdatum and Slutdatum (#73). Nothing is moved:
 *   a Projekt without them simply has none; the dates an older Historik held
 *   are dropped from it on read (`uppgraderaUppdatering`).
 * - Borttagen is only ever set by the Notion sync (#76) and says when: the old
 *   `vem` and `medFunktionsområde` are dropped.
 */
function tillVersion2(nyckel: string) {
  return (doc: unknown): Doc => {
    const värde = (doc as Doc)[nyckel];
    const uppgraderat = Array.isArray(värde) ? värde.map(utanGammalBorttagen) : utanGammalBorttagen(värde);
    return { ...(doc as Doc), [nyckel]: uppgraderat, formatVersion: 2 };
  };
}

function utanGammalBorttagen(post: unknown): unknown {
  if (!post || typeof post !== "object" || !("borttagen" in post)) return post;
  const { borttagen, ...resten } = post as Doc & { borttagen?: { tid: string } };
  return borttagen ? { ...resten, borttagen: { tid: borttagen.tid } } : resten;
}

/**
 * Projekt-level fields an older Historik may hold and version 2 never writes:
 * the dates, now kept on the Projekt (#73), and the Avslutat mark, now that
 * status follows Läge alone (#72).
 */
const GAMLA_FÄLT = new Set(["startdatum", "slutdatum", "avslutat"]);

const utanGamlaFält = (fält: object): Doc =>
  Object.fromEntries(Object.entries(fält).filter(([f]) => !GAMLA_FÄLT.has(f)));

/**
 * The Historik log has no envelope to carry a format version, so an
 * Uppdatering from version 1 is recognised by the fields version 2 never
 * writes. Those are dropped; an Uppdatering left with no change at all (such
 * as a Markera Avslutat) is dropped with them. Milstolpar and everything else
 * are kept.
 */
export function uppgraderaUppdatering(u: Uppdatering): Uppdatering[] {
  if (!u.projekt) return [u];
  const { projekt, ...resten } = u;
  const efter = utanGamlaFält(projekt.efter);
  if (Object.keys(efter).length > 0) {
    return [{ ...resten, projekt: { före: utanGamlaFält(projekt.före), efter } } as Uppdatering];
  }
  return u.ändringar.length > 0 ? [resten] : [];
}

function versionOf(doc: unknown): number {
  if (doc && typeof doc === "object" && "formatVersion" in doc) {
    return Number((doc as Doc).formatVersion);
  }
  return 0;
}

/** Settings were added at version 2, so there is nothing older to upgrade. */
export function upgradeInställningar(raw: unknown): Inställningar {
  return (upgrade(raw, {}).inställningar ?? {}) as Inställningar;
}

/** The Notion sync status was first stored at version 2, so there is nothing older to upgrade. */
export function upgradeSynkStatus(raw: unknown): SynkStatus {
  return upgrade(raw, {}).synkStatus as SynkStatus;
}

export function upgradeFunktionsområden(raw: unknown): Funktionsområde[] {
  const doc = upgrade(raw, {
    0: (bare) => ({ formatVersion: 1, funktionsområden: bare }),
    1: tillVersion2("funktionsområden"),
  });
  return doc.funktionsområden as Funktionsområde[];
}

export function upgradePersoner(raw: unknown): Person[] {
  // Personer arrived in format version 1, so there is nothing older to upgrade.
  return upgrade(raw, { 1: tillVersion2("personer") }).personer as Person[];
}

export function upgradeProjekt(raw: unknown): Projekt {
  const doc = upgrade(raw, {
    0: (bare) => ({ formatVersion: 1, projekt: bare }),
    1: tillVersion2("projekt"),
  });
  return doc.projekt as Projekt;
}
