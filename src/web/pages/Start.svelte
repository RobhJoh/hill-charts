<script lang="ts">
  import { felText } from "../lib/fel.js";
  import type { FunktionsområdeVy, SynkStatus, UtanFunktionsområdeVy, Översikt } from "../../core/index.js";
  import Borttagna from "../components/Borttagna.svelte";
  import Nedrakning from "../components/Nedrakning.svelte";
  import ProjektCells from "../components/ProjektCells.svelte";
  import { api } from "../lib/api.js";
  import { signatur } from "../lib/signatur.svelte.js";
  import { funktionsområdeHref } from "../lib/links.js";
  import StillaAntal from "../components/StillaAntal.svelte";
  import NotionStatus from "../components/NotionStatus.svelte";
  import { samladStatus } from "../lib/stilla.js";
  import { STATUS_ORD } from "../lib/status.js";
  import { visaTid } from "../lib/historik.js";

  let översikt = $state<Översikt | undefined>();
  let utan = $state<UtanFunktionsområdeVy | null>(null);
  let borttagna = $state<FunktionsområdeVy[]>([]);
  let synk = $state<SynkStatus | undefined>();
  let loadError = $state("");
  let hämtar = $state(false);
  let synkError = $state("");

  async function load() {
    try {
      [översikt, utan, borttagna, synk] = await Promise.all([
        api.overview(),
        api.utanFunktionsområde(),
        api.borttagnaFunktionsområden(),
        api.synkStatus(),
      ]);
    } catch (e) {
      loadError = felText(e, "Kunde inte läsa in");
    }
  }
  load();

  /** "5 pågående · 3 stilla · 1 över tid": counts only; the cells below show which Projekt. */
  const status = $derived(översikt ? samladStatus(översikt, utan) : undefined);

  // The sky behind the page head: a deterministic starfield (it never jumps)
  // and one orbit whose highest point, its apogee, carries the ✦ mark in the
  // accent, as in the site header (the owner's choice over the crest's gold).
  const himmel = (() => {
    let seed = 23;
    const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    return Array.from({ length: 110 }, () => ({
      cx: r() * 1240,
      cy: r() * 240,
      r: [0.6, 0.8, 1, 1.4][Math.floor(r() * 4)]!,
      o: 0.15 + r() * 0.45,
    }));
  })();
  const APOGEE = { x: 820, y: 44 };

  /** Each Borttaget Funktionsområde with every Projekt Radera would erase with it. */
  const borttagnaRader = $derived(
    borttagna.map((fo) => ({
      ...fo,
      borttagen: fo.borttagen!,
      följer: [...fo.projekt, ...fo.borttagnaProjekt].map((p) => p.namn),
    })),
  );

  async function radera(id: string, namn: string) {
    await signatur.signera((vem) => api.raderaFunktionsområde(id, namn, vem));
    await load();
  }

  async function raderaProjekt(id: string, namn: string) {
    await signatur.signera((vem) => api.raderaProjekt(id, namn, vem));
    await load();
  }

  /** Hämta från Notion nu: needs no Signatur, since it only reads Notion. */
  /** Set after the page's own fetch, so only that (not the first load) lights up "Senast hämtat". */
  let visatHämtat = $state(false);

  async function hämta() {
    hämtar = true;
    synkError = "";
    try {
      await api.synkaFrånNotion();
      visatHämtat = true;
      await load();
    } catch (e) {
      // A failed fetch is recorded in the sync state; show that warning, not a second one.
      synk = await api.synkStatus().catch(() => synk);
      if (!synk?.fel) synkError = felText(e, "Kunde inte hämta från Notion");
    } finally {
      hämtar = false;
    }
  }
</script>

<svelte:head><title>Apogee</title></svelte:head>

<div class="page">
  <div class="himmel">
    <div class="rymd" aria-hidden="true">
      <svg viewBox="0 0 1240 240" preserveAspectRatio="xMidYMin slice">
        {#each himmel as h, i (i)}
          <circle cx={h.cx} cy={h.cy} r={h.r} fill="var(--star)" opacity={h.o} />
        {/each}
        <defs>
          <radialGradient id="apogee-glöd">
            <stop offset="0" stop-color="var(--red)" stop-opacity=".5" />
            <stop offset=".35" stop-color="var(--red)" stop-opacity=".16" />
            <stop offset="1" stop-color="var(--red)" stop-opacity="0" />
          </radialGradient>
        </defs>
        <path class="bana inre" pathLength="1" d="M 420 270 A 400 170 0 0 1 1220 270" />
        <path class="bana" pathLength="1" d="M 260 270 A 560 226 0 0 1 1380 270" />
        <g class="apogee" transform="translate({APOGEE.x - 11} {APOGEE.y - 11})">
          <circle cx="11" cy="11" r="34" fill="url(#apogee-glöd)" />
          <path d="M11 1 L12.6 9.4 L21 11 L12.6 12.6 L11 21 L9.4 12.6 L1 11 L9.4 9.4Z" />
        </g>
      </svg>
    </div>
    <div class="pagehead">
      <div>
        <h1>Alla Funktionsområden</h1>
        {#if status}
          <p class="läge">
            <span><b>{status.pågående}</b> pågående</span>
            {#if status.stilla > 0}<span class="sep" aria-hidden="true">·</span><StillaAntal antal={status.stilla} />{/if}
            {#if status.överTid > 0}<span class="sep" aria-hidden="true">·</span><span class="övertid"
                ><b>{status.överTid}</b> över tid</span
              >{/if}
            {#if status.stilla === 0 && status.överTid === 0}<span class="sep" aria-hidden="true">·</span><span
                >inget står still</span
              >{/if}
          </p>
        {/if}
      </div>
      <!-- Funktionsområden and Projekt come from Notion (ADR 0003); a plain outlined button, as before. -->
      <div class="synk">
        <button class="hämta" onclick={hämta} disabled={hämtar} aria-busy={hämtar}>
          {#if hämtar}
            <!-- A small body in orbit while the fetch runs. -->
            <svg class="omlopp" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true">
              <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-opacity=".3" />
              <circle cx="8" cy="2" r="2" fill="currentColor" />
            </svg>
          {/if}
          {hämtar ? "Hämtar…" : "Hämta från Notion nu"}
        </button>
        {#if synk}
          <!-- Each new fetch time lights up once: the receipt that it went through. -->
          {#key synk.senastHämtat}
            <p class="meta" class:tänd={visatHämtat}>
              Senast hämtat från Notion: {synk.senastHämtat ? visaTid(synk.senastHämtat) : "aldrig"}
            </p>
          {/key}
          {#if synk.fel}
            <!-- A failed fetch changed nothing: Apogee shows what it last fetched. -->
            <p class="error" role="status">
              Kunde inte hämta från Notion {visaTid(synk.fel.tid)}. Visar det som senast hämtades.
            </p>
          {/if}
        {/if}
        {#if synkError}<p class="error" role="alert">{synkError}</p>{/if}
      </div>
    </div>
  </div>

  {#if loadError}
    <p class="error">{loadError}</p>
  {:else if översikt && översikt.length === 0 && !utan}
    <p class="empty">Inga Projekt ännu. Kryssa i Apogee på ett Projekt i Notion för att hämta hit det.</p>
  {:else if översikt}
    {#each översikt as fo (fo.id)}
      <section>
        <h2>
          <a href={funktionsområdeHref(fo)}>{fo.namn}<span class="pil" aria-hidden="true">›</span></a>
          <span
            >{STATUS_ORD[fo.status]}<NotionStatus status={fo.notionStatus} före=" · " /> · {fo.projekt.length} Projekt{#if fo.stilla > 0}{" · "}<StillaAntal antal={fo.stilla} />{/if}</span
          >
        </h2>
        {#if fo.nedräkning || fo.nästaMilstolpe}
          <div class="cd"><Nedrakning nedräkning={fo.nedräkning} nästaMilstolpe={fo.nästaMilstolpe} liten /></div>
        {/if}
        <ProjektCells projekt={fo.projekt} />
      </section>
    {/each}
    {#if utan}
      <!-- Not a Funktionsområde: no page, dates, status or Över tid of its own (GLOSSARY). -->
      <section>
        <h2>
          <span class="utan">Utan funktionsområde</span>
          <span>{utan.projekt.length} Projekt</span>
        </h2>
        {#if utan.projekt.length > 0}<ProjektCells projekt={utan.projekt} />{/if}
        <Borttagna rubrik="Borttagna Projekt utan funktionsområde" rader={utan.borttagnaProjekt} onradera={raderaProjekt} />
      </section>
    {/if}
  {/if}

  <Borttagna rubrik="Borttagna Funktionsområden" rader={borttagnaRader} onradera={radera} />
</div>

<style>
  section {
    margin-top: 40px;
  }
  h2 {
    font: 600 18px Barlow, system-ui, sans-serif;
    display: flex;
    justify-content: space-between;
    align-items: baseline;
    border-bottom: 1px solid var(--line);
    padding-bottom: 10px;
    margin-bottom: 6px;
  }
  h2 a {
    text-decoration: none;
  }
  h2 span.utan {
    font: inherit;
    color: var(--tx);
  }
  h2 a:hover {
    text-decoration: underline;
  }
  /* The heading opens the Funktionsområde page: a quiet arrow says so without hover. */
  h2 .pil {
    font: inherit;
    margin-left: 0.3em;
    color: var(--dim);
  }
  h2 a:hover .pil {
    color: var(--tx);
  }
  h2 span {
    font: 400 14px Barlow, system-ui, sans-serif;
    color: var(--dim);
  }
  .cd {
    margin: 4px 0 10px;
  }
  /* Cells right under the heading use its rule as their top edge (no double line). */
  h2:has(+ :global(.cells)) {
    margin-bottom: 0;
  }
  h2 + :global(.cells) {
    border-top: 0;
  }
  /* The page head sits in a strip of night sky that fades into the page. */
  .himmel {
    position: relative;
    isolation: isolate;
    margin: -36px -28px 0;
    padding: 56px 28px 30px;
  }
  .rymd {
    position: absolute;
    inset: 0;
    z-index: -1;
    background: radial-gradient(
      ellipse 42% 85% at 66% 8%,
      color-mix(in oklab, var(--orbit) 18%, transparent),
      transparent 70%
    );
    mask-image: linear-gradient(to bottom, #000 45%, transparent), linear-gradient(to right, transparent, #000 6%, #000 94%, transparent);
    mask-composite: intersect;
    pointer-events: none;
  }
  .rymd svg {
    width: 100%;
    height: 100%;
    display: block;
  }
  .bana {
    fill: none;
    stroke: var(--orbit);
    stroke-width: 1.1;
    opacity: 0.7;
    stroke-dasharray: 1;
    animation: rita 1.6s cubic-bezier(0.16, 1, 0.3, 1) both;
  }
  .apogee path {
    fill: var(--red);
  }
  /* A second, lower orbit for depth: fainter, drawn a beat later. */
  .bana.inre {
    stroke: var(--line);
    opacity: 0.9;
    stroke-width: 1;
    animation-delay: 0.25s;
  }
  .apogee {
    transform-box: fill-box;
    transform-origin: center;
    animation: tänd 0.7s cubic-bezier(0.16, 1, 0.3, 1) 1.1s both;
  }
  @keyframes rita {
    from {
      stroke-dashoffset: 1;
    }
    to {
      stroke-dashoffset: 0;
    }
  }
  @keyframes tänd {
    from {
      opacity: 0;
      scale: 0.4;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .bana,
    .apogee {
      animation: none;
    }
  }
  .hämta {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  .omlopp {
    animation: omlopp 1.1s linear infinite;
  }
  @keyframes omlopp {
    to {
      rotate: 1turn;
    }
  }
  .tänd {
    animation: tänd-text 1.6s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes tänd-text {
    from {
      color: var(--tx);
      text-shadow: 0 0 12px color-mix(in oklab, var(--orbit) 70%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .omlopp,
    .tänd {
      animation: none;
    }
  }
  .läge {
    margin-top: 8px;
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 2px 8px;
    color: var(--mid);
  }
  .läge b {
    font-weight: 600;
    color: var(--tx);
  }
  .läge .sep {
    color: var(--dim);
  }
  .läge .övertid b {
    color: inherit;
  }
  @media (max-width: 900px) {
    .himmel {
      margin: -24px -16px 0;
      padding: 36px 16px 22px;
    }
  }
  .synk {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
  }
  .synk p {
    margin: 0;
    text-align: right;
  }
  .övertid {
    color: var(--redtx);
  }
</style>
