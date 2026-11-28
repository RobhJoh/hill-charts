<script lang="ts">
  // Länk: Kopiera länk. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
</script>

<svg
  class="ikon ikon-lank"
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
><g class="g"><path class="p1" pathLength="1" d="M10.375 7.875H7A4.125 4.125 0 0 0 7 16.125H10.375"/><path class="p2" pathLength="1" d="M13.625 7.875H17A4.125 4.125 0 0 1 17 16.125H13.625"/><path class="p3" pathLength="1" d="M8 12L16 12"/></g></svg>
