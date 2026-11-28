<script lang="ts">
  // → and ← step the Genomgång (#97). Mounted inside the Genomgång bar, so it
  // listens exactly where the bar is shown (never in the Notion embed). The
  // window listener runs after element handlers, so a focused Scope dot that
  // moves its Scope has already called preventDefault and keeps the key.
  import type { GenomgångVy } from "../../core/index.js";
  import { stegHref } from "../lib/genomgang.js";
  import { stegFrånTangent } from "../lib/piltangenter.js";
  import { router } from "../lib/router.svelte.js";
  import { signatur } from "../lib/signatur.svelte.js";

  let { g }: { g: Pick<GenomgångVy, "föregående" | "nästa"> } = $props();

  // Open dialogs and popovers: Bädda in (modal <dialog>), Mer (role="menu"),
  // the header's Signatur menu. Not [aria-expanded]: Historik rows use it too.
  const ÖPPET_LAGER = 'dialog[open], [role="menu"], #signaturmeny';

  function tangent(e: KeyboardEvent) {
    const mål = e.target instanceof HTMLElement ? e.target : null;
    const öppen = signatur.frågar || document.querySelector(ÖPPET_LAGER) !== null;
    const steg = stegFrånTangent({ ...pick(e), mål }, öppen);
    const till = steg && g[steg];
    if (!till) return; // At an end nothing happens.
    e.preventDefault();
    router.navigate(stegHref(till));
  }

  function pick({ key, defaultPrevented, altKey, ctrlKey, metaKey, shiftKey }: KeyboardEvent) {
    return { key, defaultPrevented, altKey, ctrlKey, metaKey, shiftKey };
  }
</script>

<svelte:window onkeydown={tangent} />
