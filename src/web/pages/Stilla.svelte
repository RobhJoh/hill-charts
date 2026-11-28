<script lang="ts">
  // Inställningar › Stilla: the Stilla-gräns for all of Apogee (GLOSSARY.md).
  // One number of whole days, signed like any edit, with who changed it last.
  // No Historik and no Ångra.
  import { STILLA_GRÄNS_MAX, STILLA_GRÄNS_MIN } from "../../core/index.js";
  import InstallningarFlikar from "../components/InstallningarFlikar.svelte";
  import Bock from "../ikoner/Bock.svelte";
  import { api } from "../lib/api.js";
  import { felText } from "../lib/fel.js";
  import { hjälpHref, ANKARE } from "../lib/links.js";
  import { laddaPersoner, signatur } from "../lib/signatur.svelte.js";
  import { laddaStillaGräns, stillaGräns } from "../lib/stillagrans.svelte.js";
  import type { PersonVy } from "../../core/index.js";

  let personer = $state<PersonVy[]>([]);
  let laddad = $state(false);
  let dagar = $state<number | null>(null);
  let error = $state("");
  let sparat = $state(false);
  let busy = $state(false);

  async function load() {
    try {
      [personer] = await Promise.all([laddaPersoner(), laddaStillaGräns()]);
    } catch {
      // Names fall back to "Okänd"; the value still shows.
    }
    dagar = stillaGräns.dagar;
    laddad = true;
  }
  load();

  const namnPå = (id: string) => personer.find((p) => p.id === id)?.namn ?? "Okänd";
  const datumFormat = new Intl.DateTimeFormat("sv-SE", { day: "numeric", month: "short" });
  const ord = (n: number) => (n === 1 ? "dag" : "dagar");
  const oförändrad = $derived(dagar === stillaGräns.dagar);

  async function spara(event: SubmitEvent) {
    event.preventDefault();
    error = "";
    sparat = false;
    if (dagar === null || !Number.isInteger(dagar) || dagar < STILLA_GRÄNS_MIN || dagar > STILLA_GRÄNS_MAX) {
      error = `Skriv hela dagar, ${STILLA_GRÄNS_MIN}–${STILLA_GRÄNS_MAX}.`;
      return;
    }
    const nya = dagar;
    busy = true;
    try {
      stillaGräns.sätt(await signatur.signera((vem) => api.ändraStillaGräns(nya, vem)));
      personer = await laddaPersoner();
      sparat = true;
    } catch (e) {
      error = felText(e);
    } finally {
      busy = false;
    }
  }
</script>

<svelte:head><title>Stilla · Apogee</title></svelte:head>

<div class="page">
  <InstallningarFlikar aktiv="stilla" />
  <h1>Stilla</h1>
  <p class="intro">
    En Scope är <a href={hjälpHref(ANKARE.stilla)}>Stilla</a> när dess Läge inte har ändrats på fler dagar än
    Stilla-gränsen. Gränsen gäller alla Projekt.
  </p>

  {#if laddad}
    <form onsubmit={spara} novalidate>
      <label>
        <span class="cap">Stilla efter</span>
        <span class="falt">
          <input
            type="number"
            inputmode="numeric"
            min={STILLA_GRÄNS_MIN}
            max={STILLA_GRÄNS_MAX}
            step="1"
            bind:value={dagar}
            oninput={() => ((sparat = false), (error = ""))}
            aria-describedby="stilla-hjalp{error ? ' stilla-fel' : ''}"
            aria-invalid={error ? "true" : undefined}
          />
          <span>{ord(dagar ?? 0)} utan ändrat Läge</span>
        </span>
      </label>
      <button class="pr" disabled={busy || oförändrad}><Bock />Spara</button>
      <p id="stilla-hjalp" class="meta">
        Hela dagar, {STILLA_GRÄNS_MIN}–{STILLA_GRÄNS_MAX}.
        {#if stillaGräns.ändrad}
          Ändrad av {namnPå(stillaGräns.ändrad.vem)} {datumFormat.format(new Date(stillaGräns.ändrad.tid)).replace(/\.$/, "")}.
        {:else}
          Standardvärde.
        {/if}
      </p>
      {#if error}<p id="stilla-fel" class="error" role="alert">{error}</p>{/if}
      {#if sparat}<p class="ok" role="status">Sparat. Nu räknas en Scope som stilla efter {stillaGräns.dagar} {ord(stillaGräns.dagar)}.</p>{/if}
    </form>
  {/if}
</div>

<style>
  .intro {
    max-width: 560px;
  }
  form {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    flex-wrap: wrap;
    margin: 28px 0 8px;
  }
  label {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .falt {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  input {
    width: 6em;
    min-height: 44px;
  }
  button {
    min-height: 44px;
  }
  form p {
    flex-basis: 100%;
    margin: 0;
  }
  .ok {
    color: var(--tx);
  }
</style>
