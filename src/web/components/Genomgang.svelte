<script lang="ts">
  // The Genomgång bar at the bottom of a Funktionsområde or Projekt page:
  // Föregående and Nästa (each naming its page) around the place and counter.
  // Fetched once when mounted (App remounts the page on every route change);
  // not updated live. Links are plain internal links, so the router and the
  // browser history handle them. Never shown in the Notion embed.
  import type { GenomgångPlats, GenomgångSteg, GenomgångVy } from "../../core/index.js";
  import { api } from "../lib/api.js";
  import { platsText, stegHref } from "../lib/genomgang.js";
  import PilHoger from "../ikoner/PilHoger.svelte";
  import PilVanster from "../ikoner/PilVanster.svelte";
  import Piltangenter from "./Piltangenter.svelte";

  let {
    plats,
    egenKant = true,
  }: {
    plats: GenomgångPlats;
    /** Draws its own top rule and the space above it; false where the page's row already draws them. */
    egenKant?: boolean;
  } = $props();

  let vy = $state<GenomgångVy | null>(null);

  $effect(() => {
    const p = plats;
    let aktuell = true;
    api.genomgång(p).then(
      (svar) => {
        if (aktuell) vy = svar;
      },
      () => {
        // The bar is a convenience: without it the page still works.
        if (aktuell) vy = null;
      },
    );
    return () => {
      aktuell = false;
    };
  });
</script>

<!-- A neighbour's name; a recently Avslutat one gets the light blue ✦ and the
     word "Avslutat" in full contrast (DESIGN.md's Klar-regeln). -->
{#snippet granne(s: GenomgångSteg)}
  {#if s.avslutat}<span class="klar" aria-hidden="true">✦</span>{/if}<span class="namn">{s.namn}</span>{#if s.avslutat}
    <span class="avslutat">Avslutat</span>{/if}
{/snippet}

{#if vy}
  <Piltangenter genomgång={vy} />
  <nav class="genomgang" class:egenKant aria-label="Genomgång">
    {#if vy.föregående}
      <a class="steg före" href={stegHref(vy.föregående)}>
        <PilVanster storlek={18} />
        <span class="text"><span class="riktning">Föregående:</span> {@render granne(vy.föregående)}</span>
      </a>
    {:else}
      <button type="button" class="steg före" disabled>
        <PilVanster storlek={18} />
        <span class="text">Inget före, det här är första steget</span>
      </button>
    {/if}
    <span class="plats">{platsText(vy)}</span>
    {#if vy.nästa}
      <a class="steg nästa" href={stegHref(vy.nästa)}>
        <span class="text"><span class="riktning">Nästa:</span> {@render granne(vy.nästa)}</span>
        <PilHoger storlek={18} />
      </a>
    {:else}
      <button type="button" class="steg nästa" disabled>
        <span class="text">Inget mer, det här är sista steget</span>
        <PilHoger storlek={18} />
      </button>
    {/if}
  </nav>
{/if}

<style>
  .genomgang {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
    align-items: center;
    gap: 12px 20px;
    padding: 14px 0;
  }
  .egenKant {
    margin-top: 48px;
    border-top: 1px solid var(--line);
  }
  .steg {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 44px;
    padding: 8px 10px;
    border: 0;
    border-radius: 6px;
    background: none;
    font: inherit;
    font-size: 14px;
    color: var(--tx);
    text-decoration: none;
    min-width: 0;
  }
  a.steg:hover {
    background: var(--sel);
  }
  .före {
    justify-self: start;
  }
  .nästa {
    justify-self: end;
    text-align: right;
  }
  .text {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .riktning {
    color: var(--dim);
  }
  .namn {
    font-weight: 600;
  }
  .klar {
    color: var(--klar);
    margin-right: 0.25em;
  }
  .avslutat {
    color: var(--tx);
  }
  button.steg:disabled {
    color: var(--dim);
    cursor: default;
  }
  .plats {
    font-size: 13px;
    color: var(--dim);
    text-align: center;
    white-space: nowrap;
  }

  @media (max-width: 900px) {
    .genomgang {
      grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    }
    .plats {
      grid-column: 1 / -1;
      grid-row: 1;
    }
  }
</style>
