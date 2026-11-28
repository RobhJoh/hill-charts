<script lang="ts">
  // The small sky chart shown for a Projekt in lists: the orbit with a dot per
  // Scope in its Läge colour. Stilla Scopes are drawn dimmer with a red ring.
  import { hillY, lägeFärg, type Tema } from "../lib/hill.js";
  import { stapelnivåer } from "../lib/minihill.js";

  let {
    scopes = [],
    tema,
    width = 180,
    height = 50,
    topp = false,
    himmel = false,
  }: {
    scopes?: { läge: number; stilla: boolean }[];
    tema: Tema;
    width?: number;
    height?: number;
    /** A thin mark at the top of the hill, where uppför turns to nedför. */
    topp?: boolean;
    /** A faint starfield behind the orbit and a glow round each Scope (the start page's cells). */
    himmel?: boolean;
  } = $props();

  // A deterministic starfield for the size, so it never jumps on re-render.
  const bakgrund = $derived.by(() => {
    if (!himmel) return [];
    let seed = 11 + width;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: Math.round(width / 14) }, () => ({
      cx: r() * width,
      cy: r() * height,
      r: [0.5, 0.6, 0.8, 1][Math.floor(r() * 4)]!,
      o: 0.12 + r() * 0.3,
    }));
  });

  const skala = $derived(height / 50);
  const x = (läge: number) => 6 + ((width - 12) * läge) / 100;
  const y = (läge: number) => height - 8 * skala - (height - 18 * skala) * hillY(läge);

  // Dots within 2 Läge of each other stack in a small column, so three
  // Scopes on Läge 0 show as three dots: upward low on the orbit, downward
  // near the crest where there is no room above.
  const STEG = 5;
  const nivåer = $derived(stapelnivåer(scopes.map((s) => s.läge)));
  const cy = (läge: number, i: number) =>
    y(läge) + (hillY(läge) < 0.5 ? -1 : 1) * (nivåer[i] ?? 0) * STEG * skala;

  const path = $derived(
    Array.from({ length: 26 }, (_, j) => {
      const läge = j * 4;
      return `${j ? "L" : "M"}${x(läge).toFixed(1)},${y(läge).toFixed(1)}`;
    }).join(" "),
  );
</script>

<svg {width} {height} viewBox="0 0 {width} {height}" aria-hidden="true">
  {#each bakgrund as b, i (i)}
    <circle cx={b.cx} cy={b.cy} r={b.r} fill="var(--star)" opacity={b.o} />
  {/each}
  <path class="bana" d={path} fill="none" stroke="var(--orbit)" stroke-width=".8" opacity=".7" />
  {#if topp}
    <line x1={x(50)} x2={x(50)} y1={y(50) - 6 * skala} y2={y(50) + 2 * skala} stroke="var(--dim)" stroke-width="1" />
  {/if}
  {#each scopes as s, i (i)}
    {#if s.stilla}
      <circle cx={x(s.läge)} cy={cy(s.läge, i)} r={4 * skala} fill="none" stroke="var(--red)" stroke-width=".8" stroke-dasharray="2 1.5" />
    {/if}
    {#if himmel && !s.stilla}
      <circle cx={x(s.läge)} cy={cy(s.läge, i)} r={6.5 * skala} fill={lägeFärg(s.läge, tema)} opacity=".16" />
    {/if}
    <circle cx={x(s.läge)} cy={cy(s.läge, i)} r={(s.stilla ? 1.8 : 2.6) * skala} fill={lägeFärg(s.läge, tema)} />
  {/each}
</svg>
