<script lang="ts">
  // Person: Signatur i Embed. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
</script>

<svg
  class="ikon ikon-person"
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
><g class="g"><path class="p1" pathLength="1" d="M8 7.5A4 4 0 1 1 16 7.5A4 4 0 1 1 8 7.5Z"/><path class="p2" pathLength="1" d="M4.875 18.906C4.875 16.68 6.68 14.875 8.906 14.875L15.094 14.875C17.32 14.875 19.125 16.68 19.125 18.906L19.125 18.906C19.125 19.579 18.579 20.125 17.906 20.125L6.094 20.125C5.421 20.125 4.875 19.579 4.875 18.906Z"/></g></svg>
