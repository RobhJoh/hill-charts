<script lang="ts">
  // Penna: Byt namn, Ändra. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
</script>

<svg
  class="ikon ikon-penna"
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
><g class="g"><path class="p1" pathLength="1" d="M5.785 20.307C4.388 20.841 3.735 21.09 3.323 20.677C2.91 20.265 3.159 19.612 3.693 18.215L4.433 16.279L16.843 3.869C17.141 3.571 17.741 2.971 18.487 2.971C19.232 2.971 19.832 3.571 20.131 3.869L20.131 3.869C20.429 4.168 21.029 4.768 21.029 5.513C21.029 6.259 20.429 6.859 20.131 7.157L7.721 19.567Z"/><path class="p2" pathLength="1" d="M15.605 5.107L18.893 8.395"/></g></svg>
