<script lang="ts">
  // → and ← step the Genomgång (#97). Mounted inside the Genomgång bar, so it
  // listens exactly where the bar is shown (never in the Notion embed). The
  // window listener runs after element handlers, so a focused Scope dot that
  // moves its Scope has already called preventDefault and keeps the key.
  import type { GenomgångVy } from "../../core/index.js";
  import { stegHref } from "../lib/genomgang.js";
  import { stegFrånTangent, type Tangent } from "../lib/piltangenter.js";
  import { router } from "../lib/router.svelte.js";
  import { signatur } from "../lib/signatur.svelte.js";

  let { genomgång }: { genomgång: Pick<GenomgångVy, "föregående" | "nästa"> } = $props();

  // Open dialogs and popovers. Generic: any open <dialog>, modal or popover
  // (so new ones block the keys too). Named: Mer (role="menu") and the
  // header's Signatur menu. Not [aria-expanded]: Historik rows use it too.
  const ÖPPET_LAGER = 'dialog[open], [aria-modal="true"], [role="menu"], #signaturmeny';

  function öppetLager(): boolean {
    if (signatur.frågar || document.querySelector(ÖPPET_LAGER) !== null) return true;
    try {
      return document.querySelector(":popover-open") !== null;
    } catch {
      return false; // A browser without the Popover API has no open popovers.
    }
  }

  function tangentFrån(e: KeyboardEvent): Tangent {
    const { key, defaultPrevented, altKey, ctrlKey, metaKey, shiftKey } = e;
    const mål = e.target instanceof HTMLElement ? e.target : null;
    return { key, defaultPrevented, altKey, ctrlKey, metaKey, shiftKey, mål };
  }

  function tangent(e: KeyboardEvent) {
    const riktning = stegFrånTangent(tangentFrån(e), öppetLager());
    const till = riktning && genomgång[riktning];
    if (!till) return; // At an end nothing happens.
    e.preventDefault();
    router.navigate(stegHref(till));
  }
</script>

<svelte:window onkeydown={tangent} />
