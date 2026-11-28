// The Stilla-gräns (GLOSSARY.md) as the web knows it: the default until the
// server answers, then the stored value, reloaded on every page change so an
// open tab picks up a change the next time it loads data.
import { STANDARD_STILLA_GRÄNS, type StillaGränsVy } from "../../core/index.js";
import { api } from "./api.js";

let vy = $state<StillaGränsVy>({ dagar: STANDARD_STILLA_GRÄNS, ändrad: null });

export const stillaGräns = {
  get dagar() {
    return vy.dagar;
  },
  get ändrad() {
    return vy.ändrad;
  },
  /** After a save, so this tab shows the new value at once. */
  sätt(ny: StillaGränsVy) {
    vy = ny;
  },
};

/** Fetches the stored Stilla-gräns; keeps what it has if the server can't be reached. */
export async function laddaStillaGräns(): Promise<void> {
  try {
    vy = await api.stillaGräns();
  } catch {
    // Offline or failing: keep the last known value.
  }
}
