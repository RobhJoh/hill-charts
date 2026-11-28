<script lang="ts">
  // Utan funktionsområde (#95): the Projekt that belong to no Funktionsområde,
  // with the same cells as a Funktionsområde page. Not a Funktionsområde: no
  // dates, Funktionsansvarig or status (GLOSSARY). Exists only while some
  // Projekt has no Funktionsområde; otherwise "Finns inte längre".
  import { felText } from "../lib/fel.js";
  import type { UtanFunktionsområdeVy } from "../../core/index.js";
  import Borttagna from "../components/Borttagna.svelte";
  import Genomgang from "../components/Genomgang.svelte";
  import ProjektCells from "../components/ProjektCells.svelte";
  import { api } from "../lib/api.js";
  import { signatur } from "../lib/signatur.svelte.js";
  import Saknas from "./Saknas.svelte";

  let utan = $state<UtanFunktionsområdeVy | undefined>();
  let saknas = $state(false);
  let loadError = $state("");

  async function load() {
    try {
      const svar = await api.utanFunktionsområde();
      if (svar) utan = svar;
      else saknas = true;
    } catch (e) {
      loadError = felText(e, "Kunde inte läsa in");
    }
  }
  load();

  async function raderaProjekt(projektId: string, namn: string) {
    await signatur.signera((vem) => api.raderaProjekt(projektId, namn, vem));
    await load();
  }
</script>

<svelte:head>
  <title>{saknas ? "Finns inte längre · Apogee" : "Utan funktionsområde · Apogee"}</title>
</svelte:head>

{#if saknas}
  <Saknas längre />
{:else}
  <div class="page">
    <div class="crumbs"><a href="/">Alla Funktionsområden</a></div>
    {#if loadError}
      <p class="error">{loadError}</p>
    {:else if utan}
      <div class="pagehead">
        <div>
          <div class="titlerow">
            <h1>Utan funktionsområde</h1>
          </div>
          <div class="meta">{utan.projekt.length} Projekt</div>
        </div>
      </div>

      {#if utan.projekt.length > 0}
        <section>
          <ProjektCells projekt={utan.projekt} stor />
        </section>
      {/if}

      <Borttagna rubrik="Borttagna Projekt" rader={utan.borttagnaProjekt} onradera={raderaProjekt} />

      <Genomgang plats={{ typ: "utan-funktionsområde" }} />
    {/if}
  </div>
{/if}

<style>
  section {
    margin-top: 32px;
  }
</style>
