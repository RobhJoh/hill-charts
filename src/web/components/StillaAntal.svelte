<script lang="ts">
  // A count of Stilla Scopes ("2 stilla") in the accent text colour, explained
  // by a title on hover and by hidden text for screen readers.
  import { stillaFörklaring } from "../lib/stilla.js";
  import { stillaGräns } from "../lib/stillagrans.svelte.js";

  let { antal }: { antal: number } = $props();
  const förklaring = $derived(stillaFörklaring(stillaGräns.dagar));
</script>

<span class="stilla" title={förklaring}
  >{antal} stilla<span class="sr">: {förklaring.toLowerCase()}</span></span
>

<style>
  .stilla {
    color: var(--redtx);
    font-style: normal;
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }
</style>
