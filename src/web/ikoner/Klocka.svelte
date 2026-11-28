<script lang="ts">
  // Klocka med pil: Historik. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
</script>

<svg
  class="ikon ikon-klocka"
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
><g class="g"><path class="p1" pathLength="1" d="M4.643 10.337A7.875 7.875 0 1 1 6.682 17.943"/><path class="p2" pathLength="1" d="M3.389 7.069L4.643 10.337L7.911 9.083"/><path class="p3" pathLength="1" d="M12 12.375L12 7.75"/><path class="p4" pathLength="1" d="M12 12.375L15.605 14.456"/></g></svg>
