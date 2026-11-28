<script lang="ts">
  // Person med växelpilar: Byt Ägare. Kubai Line, 24-rutnät, streck 1,75. Rörelsen finns i ikoner.css:
  // den spelas på hover/fokus av knappen eller länken runt ikonen, och en gång när
  // `handelse` är satt (komponenten monteras då med rörelsen).
  let { storlek = 20, handelse = false }: { storlek?: number; handelse?: boolean } = $props();
  const id = $props.id();
</script>

<svg
  class="ikon ikon-personbyt"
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
><defs><mask id="{id}-m0" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff" stroke="none"/><path d="M10.975 17A6.025 6.025 0 1 1 23.025 17A6.025 6.025 0 1 1 10.975 17Z" fill="#000" stroke="none"/></mask><mask id="{id}-m1" maskUnits="userSpaceOnUse" x="-6" y="-6" width="36" height="36"><rect x="-6" y="-6" width="36" height="36" fill="#fff" stroke="none"/><path d="M10.975 17A6.025 6.025 0 1 1 23.025 17A6.025 6.025 0 1 1 10.975 17Z" fill="#000" stroke="none"/></mask></defs><g class="g"><g class="p1" mask="url(#{id}-m0)"><path pathLength="1" d="M8 7.5A4 4 0 1 1 16 7.5A4 4 0 1 1 8 7.5Z"/></g><g class="p2" mask="url(#{id}-m1)"><path pathLength="1" d="M4.875 18.906C4.875 16.68 6.68 14.875 8.906 14.875L15.094 14.875C17.32 14.875 19.125 16.68 19.125 18.906L19.125 18.906C19.125 19.579 18.579 20.125 17.906 20.125L6.094 20.125C5.421 20.125 4.875 19.579 4.875 18.906Z"/></g><path class="p3" pathLength="1" d="M13.938 15L20.063 15M18.462 13.4L20.063 15L18.462 16.6"/><path class="p4" pathLength="1" d="M20.063 19L13.938 19M15.537 17.4L13.938 19L15.537 20.6"/></g></svg>
