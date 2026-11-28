<script lang="ts">
  // Papperskorg: Ta bort, Radera. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
</script>

<svg
  class="ikon ikon-papperskorg"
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
><g class="g"><path class="p1" pathLength="1" d="M5.875 9.75V18.75A2.375 2.375 0 0 0 8.25 21.125H15.75A2.375 2.375 0 0 0 18.125 18.75V9.75"/><path class="p2" pathLength="1" d="M9.963 12.4L9.963 17.675"/><path class="p3" pathLength="1" d="M14.037 12.4L14.037 17.675"/><path class="p4" pathLength="1" d="M9 6V3.875A1 1 0 0 1 10 2.875H14A1 1 0 0 1 15 3.875V6M4.875 6L19.125 6"/></g></svg>
