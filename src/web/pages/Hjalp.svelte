<script lang="ts">
  // Hjälp: what a Hill chart is and how it is used, in Swedish and in our own
  // words, after Shape Up chapter 13. The prose lives here; the dinner stages,
  // the stepping and the example Scopes come from lib/hjalp.ts, the section anchors from
  // lib/links.ts. Both charts are the real Hill chart, read-only (no `onflytta`), and
  // marked as examples. Public page: no names, customers or internal links.
  import HillChart from "../components/HillChart.svelte";
  import {
    exempelScopes,
    MIDDAGEN,
    middagScope,
    SHAPE_UP_AVSNITT,
    shapeUpHref,
    stega,
    type Riktning,
  } from "../lib/hjalp.js";
  import { ANKARE, hjälpHref } from "../lib/links.js";
  import { stillaGräns } from "../lib/stillagrans.svelte.js";
  import { tema } from "../lib/tema.svelte.js";

  const nu = new Date();
  /** The invented Scopes on the Läsa diagrammet chart. */
  const exempel = $derived(exempelScopes(nu, stillaGräns.dagar));
  let steg = $state(0);
  const först = $derived(steg === 0);
  const sist = $derived(steg === MIDDAGEN.length - 1);
  const aktuellt = $derived(MIDDAGEN[steg]!);

  /** The dinner as one Scope on the chart. */
  const middagen = $derived([middagScope(aktuellt.läge, nu)]);

  // The controls stay focusable at the ends (aria-disabled, not disabled), so
  // keyboard focus is never lost; stepping past an end does nothing.
  const stegaTill = (riktning: Riktning) => (steg = stega(steg, riktning));

  /** The table of contents, in page order. */
  const innehåll = [
    { ankare: ANKARE.middagen, rubrik: "Middagen" },
    { ankare: ANKARE.läsaDiagrammet, rubrik: "Läsa diagrammet" },
    { ankare: ANKARE.väljaLäge, rubrik: "Välja Läge" },
    { ankare: ANKARE.stilla, rubrik: "Stilla" },
    { ankare: ANKARE.ordnaScopes, rubrik: "Ordna Scopes" },
    { ankare: ANKARE.redigera, rubrik: "Redigera" },
    { ankare: ANKARE.såAnvänderViDen, rubrik: "Så använder vi den" },
  ];
</script>

<svelte:head><title>Hjälp · Apogee</title></svelte:head>

<div class="page">
  <article>
    <h1>Hill chart</h1>
    <p class="ingress">
      En Hill chart visar var varje Scope står, mätt i vad som är okänt, inte i hur mycket som är gjort. Till vänster, Utforskar,
      finns saker kvar att lista ut. Vid Krönet är det okända löst. Till höger, Genomför, återstår bara jobbet.
    </p>

    <nav class="innehall" aria-label="Innehåll">
      <p class="cap">Innehåll</p>
      <ol>
        {#each innehåll as { ankare, rubrik } (ankare)}
          <li><a href={hjälpHref(ankare)}>{rubrik}</a></li>
        {/each}
      </ol>
    </nav>

    <section>
      <h2 id={ANKARE.middagen}>Middagen</h2>
      <p>Du ska bjuda vänner på middag om ett par veckor. Stega igenom förberedelserna.</p>

      <figure>
        <figcaption class="cap">Exempel</figcaption>
        <div class="chart">
          <HillChart namn="Middagen, ett exempel" scopes={middagen} tema={tema.nu} {nu} />
        </div>
        <div class="steg">
          <p class="stegtext" aria-live="polite">
            <span class="cap">Steg {steg + 1} av {MIDDAGEN.length}</span>
            <span>{aktuellt.text}</span>
          </p>
          <div class="knappar">
            <button aria-disabled={först} onclick={() => stegaTill("föregående")}>Föregående</button>
            <button aria-disabled={sist} onclick={() => stegaTill("nästa")}>Nästa</button>
          </div>
        </div>
      </figure>

      <p>
        Till vänster går det inte att säga hur långt det är kvar. Efter Krönet ser du varje steg som återstår.
      </p>
    </section>

    <section>
      <h2 id={ANKARE.läsaDiagrammet}>Läsa diagrammet</h2>

      <figure>
        <figcaption class="cap">Exempel, påhittade Scopes</figcaption>
        <div class="chart">
          <HillChart namn="Ett påhittat Projekt, ett exempel" scopes={exempel} tema={tema.nu} {nu} />
        </div>
      </figure>

      <dl class="begrepp">
        <div>
          <dt>Läge</dt>
          <dd>
            Var punkten står: från början av Utforskar, över Krönet, till Läge 100 där Scopen har nått målet. Det är
            osäkerhet, inte procent. En lista eller en tidsuppskattning visar bara det du redan vet om.
          </dd>
        </div>
        <div>
          <dt>Färgen</dt>
          <dd>Följer Läge, så att du med en blick ser vad som är kvar i Utforskar.</dd>
        </div>
        <div>
          <dt>Stilla</dt>
          <dd>
            Ingen ändring på mer än {stillaGräns.dagar} {stillaGräns.dagar === 1 ? "dag" : "dagar"}. Se <a href={hjälpHref(ANKARE.stilla)}>Stilla</a>.
          </dd>
        </div>
        <div>
          <dt>Avslutat</dt>
          <dd>När alla Scopes står på Läge 100. Följer bara Läge, ingen markerar det för hand.</dd>
        </div>
        <div>
          <dt>Appetit och Över tid</dt>
          <dd>
            Appetit är den tid Projektet har fått. Tiden ligger fast, omfånget får ge sig. Är Slutdatum passerat utan att
            Projektet är Avslutat är det Över tid.
          </dd>
        </div>
      </dl>
    </section>

    <section>
      <h2 id={ANKARE.väljaLäge}>Välja Läge</h2>
      <p>Utgå från vad du vet, inte från hur mycket tid du har lagt. På Utforskar:</p>
      <ol class="lista">
        <li><strong>Tänkt igenom det:</strong> en bit in.</li>
        <li><strong>Provat angreppssättet:</strong> en bra bit upp.</li>
        <li><strong>Byggt bort det okända:</strong> vid Krönet.</li>
      </ol>
      <p>Flyttas en Scope till Krönet för tidigt brukar den glida tillbaka.</p>
    </section>

    <section>
      <h2 id={ANKARE.stilla}>Stilla</h2>
      <p>
        En Scope som inte har ändrats på mer än {stillaGräns.dagar} {stillaGräns.dagar === 1 ? "dag" : "dagar"} är Stilla. Se det som en uppräckt hand: dags att
        prata.
      </p>
      <p class="betona">Prata om arbetet, inte om personen.</p>
      <p>Står den still för att den egentligen är flera Scopes? Dela upp den, så kan var och en röra sig för sig.</p>
    </section>

    <section>
      <h2 id={ANKARE.ordnaScopes}>Ordna Scopes</h2>
      <ul class="lista">
        <li>Börja med det mest grundläggande.</li>
        <li>Ta det mest riskfyllda uppför Utforskar först.</li>
        <li>Välj hellre små och nya Scopes.</li>
        <li>Spara rutinarbetet till sist.</li>
      </ul>
    </section>

    <section>
      <h2 id={ANKARE.redigera}>Redigera</h2>
      <ul class="lista">
        <li><strong>Dra punkten</strong> med musen, med fingret eller i Notion. Piltangenterna fungerar också.</li>
        <li><strong>Signatur</strong> visar vem som gjorde varje Uppdatering. Ingen inloggning.</li>
        <li>
          <strong>Historik</strong> sparar allt. <strong>Ångra</strong> tar tillbaka en Uppdatering,
          <strong>Återställning</strong> sätter tillbaka hela Hill chart.
        </li>
      </ul>
    </section>

    <section>
      <h2 id={ANKARE.såAnvänderViDen}>Så använder vi den</h2>
      <ul class="lista">
        <li>Uppdatera dina Scopes före produktmötet.</li>
        <li>Prata om de Scopes som är Stilla.</li>
        <li>Gör mindre i stället för att förlänga tiden.</li>
      </ul>
    </section>

    <p class="kalla">
      Mer i Shape Up, kapitel 13 (på engelska):
      <a href={shapeUpHref(SHAPE_UP_AVSNITT.enKulle)} target="_blank" rel="noopener">arbete är som en kulle</a>,
      <a href={shapeUpHref(SHAPE_UP_AVSNITT.uppskattningar)} target="_blank" rel="noopener">uppskattningar</a>,
      <a href={shapeUpHref(SHAPE_UP_AVSNITT.byggDigUppför)} target="_blank" rel="noopener">bygg dig uppför</a>,
      <a href={shapeUpHref(SHAPE_UP_AVSNITT.ingenSägerJagVetInte)} target="_blank" rel="noopener">ingen säger ”jag vet inte”</a>,
      <a href={shapeUpHref(SHAPE_UP_AVSNITT.rättOrdning)} target="_blank" rel="noopener">rätt ordning</a>,
      <a href={shapeUpHref(SHAPE_UP_AVSNITT.statusUtanAttFråga)} target="_blank" rel="noopener">status utan att fråga</a>.
    </p>
  </article>
</div>

<style>
  article {
    max-width: 720px;
  }
  /* DESIGN.md: Ingress, Prosa-rubrik (h2) and Prosa (p). */
  .ingress {
    margin-top: 16px;
    font-size: 18px;
    line-height: 1.5;
    color: var(--mid);
  }
  section {
    margin-top: 40px;
  }
  h2 {
    font: 600 24px/1.2 Barlow, system-ui, sans-serif;
    scroll-margin-top: 72px;
  }
  p {
    margin-top: 12px;
    line-height: 1.55;
  }
  figure {
    margin-top: 20px;
  }
  .chart {
    margin-top: 6px;
    border: 1px solid var(--line);
    background: var(--chart-ground);
  }
  .steg {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 16px;
    margin-top: 12px;
  }
  .stegtext {
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-height: 3em;
  }
  .knappar {
    display: flex;
    gap: 8px;
    flex-shrink: 0;
  }
  .knappar button {
    min-height: 44px;
  }
  /* At an end the control stays focusable but reads as unavailable. */
  .knappar button[aria-disabled="true"] {
    color: var(--dim);
    border-color: color-mix(in oklab, var(--btn) 55%, transparent);
    cursor: default;
  }
  .innehall {
    margin-top: 24px;
    padding: 12px 16px;
    border-left: 2px solid var(--line);
  }
  .innehall ol {
    margin: 6px 0 0;
    padding-left: 1.25em;
    columns: 2;
    column-gap: 32px;
  }
  .innehall li {
    padding: 3px 0;
    break-inside: avoid;
  }
  .begrepp {
    margin-top: 16px;
    display: grid;
    gap: 12px;
  }
  dt {
    font-weight: 600;
  }
  dd {
    margin: 2px 0 0;
    color: var(--mid);
    line-height: 1.5;
  }
  .lista {
    margin-top: 12px;
    padding-left: 1.25em;
  }
  .lista li {
    margin-top: 8px;
    line-height: 1.55;
  }
  .betona {
    font-weight: 600;
  }
  .kalla {
    margin-top: 24px;
    font-size: 14px;
    color: var(--dim);
  }
  @media (max-width: 599px) {
    .steg {
      flex-direction: column;
    }
    .knappar {
      width: 100%;
    }
    .knappar button {
      flex: 1;
    }
    .innehall ol {
      columns: 1;
    }
  }
</style>
