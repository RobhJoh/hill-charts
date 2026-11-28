<script lang="ts">
  // Sol: temaväxlaren i dag. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
</script>

<svg
  class="ikon ikon-sol"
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
><g class="g"><path class="p1" pathLength="1" d="M8.125 12A3.875 3.875 0 1 1 15.875 12A3.875 3.875 0 1 1 8.125 12Z"/><path class="p2" pathLength="1" d="M20.175 12L21.125 12M17.781 17.781L18.452 18.452M12 20.175L12 21.125M6.219 17.781L5.548 18.452M3.825 12L2.875 12M6.219 6.219L5.548 5.548M12 3.825L12 2.875M17.781 6.219L18.452 5.548"/></g></svg>
