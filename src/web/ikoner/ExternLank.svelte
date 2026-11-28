<script lang="ts">
  // Extern länk: Ändra i Notion och länkar ut ur Apogee. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
</script>

<svg
  class="ikon ikon-externlank"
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
><g class="g"><path class="p1" pathLength="1" d="M10 6.875H6.5A2.625 2.625 0 0 0 3.875 9.5V17.5A2.625 2.625 0 0 0 6.5 20.125H14.5A2.625 2.625 0 0 0 17.125 17.5V14"/><path class="p2" pathLength="1" d="M11 13L20.125 3.875M14.468 3.875L20.125 3.875L20.125 9.532"/></g></svg>
