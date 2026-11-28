<script lang="ts">
  import Kryss from "../ikoner/Kryss.svelte";
  import Papperskorg from "../ikoner/Papperskorg.svelte";
  import Penna from "../ikoner/Penna.svelte";
  import PersonByt from "../ikoner/PersonByt.svelte";
  import Plus from "../ikoner/Plus.svelte";
  import { tick, untrack } from "svelte";
  import { felText } from "../lib/fel.js";
  // The Scope index beside the Hill chart: Namn, Ägare and Läge, highest Läge
  // first, with the colour legend. Rows edit Namn and Ägare and remove a
  // Scope; the "Ny Scope" form adds one. The Ägare's name links to their
  // Stjärnkarta; the Ägare is changed from the selected row's action row. Writes are the parent's callbacks.
  import type { PersonVy, ScopeVy } from "../../core/index.js";
  import { lägeFärg, rampGradient, type Tema } from "../lib/hill.js";
  import { hjälpHref, personHref } from "../lib/links.js";
  import { tona } from "../lib/rorelse.js";

  let {
    scopes,
    rörda = [],
    personer,
    tema,
    valt = null,
    nyScope = $bindable(false),
    förslag = "",
    onvälj,
    onlägg,
    onbytnamn,
    onbytägare,
    ontabort,
  }: {
    scopes: ScopeVy[];
    /** Scopes just moved by someone else (live sync): their row lights up once. */
    rörda?: string[];
    /** All Personer; only active ones can be chosen as Ägare. */
    personer: PersonVy[];
    tema: Tema;
    valt?: string | null;
    /** Whether the "Ny Scope" form is open. */
    nyScope?: boolean;
    /** The Ägare the "Ny Scope" form pre-selects (the Projektledare); "" for none. */
    förslag?: string;
    onvälj: (id: string | null) => void;
    onlägg: (namn: string, ägare: string) => Promise<unknown>;
    onbytnamn: (id: string, namn: string) => Promise<unknown>;
    onbytägare: (id: string, ägare: string) => Promise<unknown>;
    ontabort: (id: string) => Promise<unknown>;
  } = $props();

  const aktiva = $derived(personer.filter((p) => p.aktiv));

  let nyNamn = $state("");
  let nyÄgare = $state("");
  let byterNamn = $state<string | null>(null);
  let byterÄgare = $state<string | null>(null);
  let nyForm = $state<HTMLFormElement>();
  let nyNamnFält = $state<HTMLInputElement>();

  // Focus Namn once the form is on screen, and bring it into view (on a phone
  // it opens far below the Ny Scope button). autofocus doesn't take here.
  // Each time it opens, the form starts from the suggested Ägare.
  $effect(() => {
    if (!nyScope) return;
    nyÄgare = untrack(() => förslag);
    tick().then(() => {
      nyNamnFält?.focus();
      nyForm?.scrollIntoView({ block: "nearest" });
    });
  });

  function stängNy() {
    nyScope = false;
    document.querySelector<HTMLElement>('[aria-controls="ny-scope"]')?.focus();
  }

  function escapeStängerNy(e: KeyboardEvent) {
    if (e.key === "Escape") stängNy();
  }

  /** A click anywhere on a Scope's row selects it (or deselects it), except on its own controls. */
  function radKlick(e: MouseEvent, id: string) {
    if ((e.target as Element).closest("a, button, input, select, form")) return;
    onvälj(id === valt ? null : id);
  }

  /** Focuses an element as soon as it is rendered. */
  function fokus(node: HTMLElement) {
    node.focus();
  }
  let namnUtkast = $state("");
  let fel = $state("");
  let upptagen = $state(false);

  async function kör(arbete: () => Promise<unknown>): Promise<boolean> {
    upptagen = true;
    fel = "";
    try {
      await arbete();
      return true;
    } catch (e) {
      fel = felText(e);
      return false;
    } finally {
      upptagen = false;
    }
  }

  async function lägg(event: SubmitEvent) {
    event.preventDefault();
    if (await kör(() => onlägg(nyNamn, nyÄgare))) {
      nyNamn = "";
      nyÄgare = "";
      nyScope = false;
    }
  }

  function börjaByta(s: ScopeVy) {
    byterÄgare = null;
    byterNamn = s.id;
    namnUtkast = s.namn;
    fel = "";
  }

  async function bytNamn(event: SubmitEvent, s: ScopeVy) {
    event.preventDefault();
    if (await kör(() => onbytnamn(s.id, namnUtkast))) byterNamn = null;
  }

  function börjaBytaÄgare(s: ScopeVy) {
    byterNamn = null;
    byterÄgare = s.id;
    fel = "";
  }

  async function bytÄgare(s: ScopeVy, ägare: string) {
    if (ägare === s.ägare.id) return;
    if (await kör(() => onbytägare(s.id, ägare))) byterÄgare = null;
  }
</script>

<section class="index" aria-label="Scopes">
  {#if nyScope}
    <form
      class="ny"
      id="ny-scope"
      aria-labelledby="ny-scope-rubrik"
      bind:this={nyForm}
      onsubmit={lägg}
    >
      <h2 id="ny-scope-rubrik">Ny Scope</h2>
      <label>
        <span class="cap">Namn</span>
        <input bind:this={nyNamnFält} bind:value={nyNamn} required maxlength="200" onkeydown={escapeStängerNy} />
      </label>
      <label>
        <span class="cap">Ägare</span>
        <select bind:value={nyÄgare} required onkeydown={escapeStängerNy}>
          <option value="" disabled>Välj Ägare …</option>
          {#each aktiva as p (p.id)}<option value={p.id}>{p.namn}</option>{/each}
        </select>
      </label>
      {#if aktiva.length === 0}
        <p class="meta">Lägg till Personer under <a href="/installningar/personer">Inställningar</a> först.</p>
      {/if}
      <div class="knappar">
        <button class="pr" disabled={upptagen || !nyNamn.trim() || !nyÄgare}><Plus />Lägg till</button>
        <button type="button" onclick={stängNy}><Kryss />Avbryt</button>
      </div>
    </form>
  {/if}

  {#if fel}<p class="error" role="alert">{fel}</p>{/if}

  {#if scopes.length === 0}
    <!-- A Projekt with no Scopes yet links to the help page (#88). -->
    <p class="meta tom">Inga Scopes ännu. <a href={hjälpHref()}>Så fungerar en Hill chart</a></p>
  {:else}
    <table>
      <!-- Fixed widths so the table fits a 320 px side column (#57): the name takes what is left and wraps. -->
      <colgroup>
        <col class="c-farg" />
        <col />
        <col class="c-agare" />
        <col class="c-lage" />
      </colgroup>
      <thead>
        <tr>
          <th scope="col"><span class="sr">Färg</span></th>
          <th scope="col">Namn</th>
          <th scope="col">Ägare</th>
          <th scope="col" class="num">Läge</th>
        </tr>
      </thead>
      <tbody>
        {#each scopes as s (s.id)}
          <!-- The whole row selects the Scope; the name's button keeps it reachable by keyboard. -->
          <tr
            class="scope"
            class:valt={s.id === valt}
            class:rörd={rörda.includes(s.id)}
            in:tona={{ duration: 300 }}
            out:tona
            onclick={(e) => radKlick(e, s.id)}
          >
            <td><span class="dot" style:background={lägeFärg(s.läge, tema)}></span></td>
            <td class="namn">
              {#if byterNamn === s.id}
                <form onsubmit={(e) => bytNamn(e, s)}>
                  <!-- svelte-ignore a11y_autofocus -->
                  <input
                    bind:value={namnUtkast}
                    aria-label="Nytt namn på {s.namn}"
                    required
                    maxlength="200"
                    autofocus
                    onkeydown={(e) => e.key === "Escape" && (byterNamn = null)}
                  />
                </form>
              {:else}
                <button class="länk" onclick={() => onvälj(s.id === valt ? null : s.id)} aria-pressed={s.id === valt}>
                  {#if s.id === valt}<span class="vm" aria-hidden="true">✦</span>{/if}{s.namn}
                </button>
              {/if}
            </td>
            <td class="ägare">
              {#if s.ägare.aktiv}
                <a href={personHref(s.ägare)} title="{s.ägare.namn}s Stjärnkarta">{s.ägare.namn}</a>
              {:else}
                <span class="inaktiv" title="{s.ägare.namn} (inaktiv)">{s.ägare.namn}</span>
              {/if}
            </td>
            <td class="num">{s.läge}{#if s.stilla}<span class="stilla" title="Ingen rörelse på {s.stillaDagar} dagar">{s.stillaDagar} d</span>{/if}</td>
          </tr>
          {#if s.id === valt}
            <tr class="valt åtg">
              <td></td>
              <td colspan="3">
                {#if byterNamn === s.id}
                  <button class="quiet" onclick={() => (byterNamn = null)}><Kryss />Avbryt</button>
                {:else if byterÄgare === s.id}
                  <select
                    value={s.ägare.id}
                    aria-label="Ny Ägare för {s.namn}"
                    disabled={upptagen}
                    use:fokus
                    onchange={(e) => bytÄgare(s, e.currentTarget.value)}
                    onkeydown={(e) => e.key === "Escape" && (byterÄgare = null)}
                  >
                    {#if !s.ägare.aktiv}
                      <option value={s.ägare.id} disabled>{s.ägare.namn} (inaktiv)</option>
                    {/if}
                    {#each aktiva as p (p.id)}<option value={p.id}>{p.namn}</option>{/each}
                  </select>
                  <button class="quiet" onclick={() => (byterÄgare = null)}><Kryss />Avbryt</button>
                {:else}
                  <button class="quiet" onclick={() => börjaByta(s)} aria-label="Byt namn på {s.namn}"><Penna />Byt namn</button>
                  <button class="quiet" onclick={() => börjaBytaÄgare(s)} aria-label="Byt Ägare för {s.namn}"><PersonByt />Byt Ägare</button>
                  <button class="quiet" onclick={() => kör(() => ontabort(s.id))} aria-label="Ta bort {s.namn}">
                    <Papperskorg />Ta bort
                  </button>
                {/if}
              </td>
            </tr>
          {/if}
        {/each}
      </tbody>
    </table>
  {/if}

  <div class="legend">
    <span class="cap">Läge</span>
    <div class="bar" style:background={rampGradient(tema)}></div>
    <div class="ticks"><span>0 uppför</span><span>50 krön</span><span>100 klar</span></div>
  </div>
</section>

<style>
  .index {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .ny {
    display: flex;
    flex-direction: column;
    gap: 10px;
    padding-bottom: 18px;
    border-bottom: 1px solid var(--line);
  }
  .ny h2 {
    font: 600 16px Barlow, system-ui, sans-serif;
  }
  .ny label {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  .knappar {
    display: flex;
    gap: 8px;
  }
  table {
    width: 100%;
    table-layout: fixed;
    border-collapse: collapse;
    font-size: 14px;
  }
  th {
    text-align: left;
    font-weight: 600;
    font-size: 13px;
    color: var(--dim);
    padding: 0 6px 8px;
    border-bottom: 1px solid var(--line);
  }
  td {
    padding: 6px;
    border-bottom: 1px solid var(--line);
    vertical-align: middle;
  }
  /* Moved by someone else: the row lights up and fades back (Ljus-inte-skugga). */
  tr.rörd td {
    animation: rörd 1.4s cubic-bezier(0.16, 1, 0.3, 1);
  }
  @keyframes rörd {
    from {
      background: color-mix(in oklab, var(--orbit) 30%, transparent);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    tr.rörd td {
      animation: none;
    }
  }
  tr.scope {
    cursor: pointer;
  }
  tr.scope:hover td {
    background: color-mix(in oklab, var(--sel) 60%, transparent);
  }
  tr.valt td,
  tr.valt.scope:hover td {
    background: var(--sel);
  }
  .vm {
    color: var(--redtx);
    font-weight: 600;
    margin-right: 0.3em;
  }
  .num {
    text-align: right;
    white-space: nowrap;
  }
  .stilla {
    display: block;
    font-size: 12px;
    color: var(--redtx);
  }
  .dot {
    display: block;
    width: 8px;
    height: 8px;
    border-radius: 50%;
  }
  .c-farg {
    width: 20px;
  }
  .c-agare {
    width: 110px;
  }
  .c-lage {
    width: 44px;
  }
  .namn {
    overflow-wrap: anywhere;
    hyphens: auto;
  }
  .namn input {
    width: 100%;
    padding: 4px 6px;
  }
  .länk {
    border: none;
    padding: 0;
    font: 500 14px Barlow, system-ui, sans-serif;
    text-align: left;
  }
  .länk:hover,
  tr.scope:hover .länk {
    text-decoration: underline;
  }
  /* One line per Scope: a long Ägare name is cut, the full name is in title. */
  .ägare {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .ägare a {
    font-weight: 500;
    text-decoration: underline;
    text-decoration-color: var(--btn);
    text-underline-offset: 3px;
  }
  .ägare a:hover {
    text-decoration-color: currentColor;
  }
  .inaktiv {
    color: var(--dim);
  }
  .åtg select {
    font-size: 13px;
    padding: 2px 4px;
    max-width: 100%;
  }
  tr.valt:has(+ tr.åtg) td {
    border-bottom: none;
  }
  .åtg td {
    padding-top: 0;
  }
  .åtg button {
    font-size: 13px;
    padding: 2px 6px;
  }
  .legend .bar {
    height: 8px;
    margin: 6px 0 4px;
  }
  .ticks {
    display: flex;
    justify-content: space-between;
    font-size: 12px;
    color: var(--dim);
  }
  .sr {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
  }
</style>
