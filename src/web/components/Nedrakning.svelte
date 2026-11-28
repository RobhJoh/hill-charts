<script lang="ts">
  // The countdown ("22 dagar kvar") with its Appetit bar, and the
  // next Milstolpe beside it. Red when Över tid. Renders nothing without dates.
  import type { Nedräkning, NästaMilstolpe } from "../../core/index.js";
  import { appetitNästanSlut } from "../lib/datum.js";

  let {
    nedräkning,
    nästaMilstolpe = null,
    liten = false,
    varnaSlut = false,
  }: {
    nedräkning: Nedräkning | null;
    nästaMilstolpe?: NästaMilstolpe | null;
    /** Compact form for lists. */
    liten?: boolean;
    /** Fill the last ~15% of the Appetit in the accent (the embed). */
    varnaSlut?: boolean;
  } = $props();

  const över = $derived(nedräkning?.läge === "över tid");
  const slut = $derived(varnaSlut && appetitNästanSlut(nedräkning));
</script>

{#if nedräkning || nästaMilstolpe}
  <span class="nedräkning" class:liten>
    {#if nedräkning}
      <span class="cd">
        <span class="text" class:över>{nedräkning.text}</span>
        {#if nedräkning.andel !== null}
          <span class="bar" aria-hidden="true">
            <span class="fill" class:över class:slut style:width="{Math.round(nedräkning.andel * 100)}%"></span>
          </span>
        {/if}
      </span>
    {/if}
    {#if nästaMilstolpe}<span class="milstolpe">◆ {nästaMilstolpe.text}</span>{/if}
  </span>
{/if}

<style>
  .nedräkning {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 6px 18px;
    font-size: 14px;
    color: var(--mid);
  }
  .liten {
    font-size: 13px;
    gap: 2px 10px;
    color: var(--dim);
  }
  .cd {
    display: inline-flex;
    flex-direction: column;
    gap: 4px;
    min-width: 150px;
  }
  .liten .cd {
    min-width: 0;
  }
  .text.över {
    color: var(--redtx);
    font-weight: 600;
  }
  .bar {
    display: block;
    height: 4px;
    background: var(--grid);
  }
  .liten .bar {
    height: 3px;
  }
  /* The bar fills from empty once, when it first appears. */
  .fill {
    display: block;
    height: 100%;
    background: var(--mid);
    animation: fyll 0.9s cubic-bezier(0.16, 1, 0.3, 1) 0.15s backwards;
  }
  @keyframes fyll {
    from {
      width: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .fill {
      animation: none;
    }
  }
  .fill.över,
  .fill.slut {
    background: var(--red);
  }
  .milstolpe {
    white-space: nowrap;
  }
</style>
