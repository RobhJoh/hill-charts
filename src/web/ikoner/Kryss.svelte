<script lang="ts">
  // Kryss: Avbryt, Stäng. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
</script>

<svg
  class="ikon ikon-kryss"
  class:handelse
  width={storlek}
  height={storlek}
  viewBox="0 0 24 24"
  aria-hidden="true"
  focusable="false"
  fill="none"
  stroke="currentColor"
  stroke-width="1.75"
  stroke-linecap="round"
  stroke-linejoin="round"
><g class="g"><path class="p1" pathLength="1" d="M5.875 5.875L18.125 18.125M18.125 5.875L5.875 18.125"/></g></svg>
