<script lang="ts">
  // Hjälp: what a Hill chart is and how it is used, in Swedish and in our own
  // words, after Shape Up chapter 13. The prose lives here; the dinner stages,
  // the stepping and the section anchors come from lib/hjalp.ts. Both charts
  // are the real Hill chart, read-only (no `onflytta`), and marked as examples.
  // Public page: no names, customers or internal links.
  import type { ScopeVy } from "../../core/index.js";
  import HillChart from "../components/HillChart.svelte";
  import { ANKARE, MIDDAGEN, SHAPE_UP_AVSNITT, shapeUpHref, stega, type Riktning } from "../lib/hjalp.js";
  import { tema } from "../lib/tema.svelte.js";

  const nu = new Date();
  let steg = $state(0);
  const först = $derived(steg === 0);
  const sist = $derived(steg === MIDDAGEN.length - 1);
  const aktuellt = $derived(MIDDAGEN[steg]!);

  /** The dinner as one Scope on the chart; its Ägare is a role, not a person. */
  const middagen: ScopeVy[] = $derived([
    {
      id: "middagen",
      namn: "Middagen",
      läge: aktuellt.läge,
      ägare: { id: "exempel", namn: "Värden", aktiv: true },
      flyttad: nu.toISOString(),
      stillaDagar: 0,
      stilla: false,
    },
  ]);

  // The controls stay focusable at the ends (aria-disabled, not disabled), so
  // keyboard focus is never lost; stepping past an end does nothing.
  const stegaTill = (riktning: Riktning) => (steg = stega(steg, riktning));
</script>

<svelte:head><title>Hjälp · Apogee</title></svelte:head>

<div class="page">
  <article>
    <h1>Hill chart</h1>
    <p class="ingress">
      En Hill chart visar var varje Scope i ett Projekt står, mätt i vad som fortfarande är okänt och inte i hur mycket
      som är gjort. Varje Scope är en punkt på kullen. På vänstra halvan, Utforskar, finns det saker kvar att lista ut. Vid
      Krönet är allt det okända löst. På högra halvan, Genomför, återstår bara att göra jobbet.
    </p>

    <section>
      <h2 id={ANKARE.middagen}>Middagen</h2>
      <p>
        Exemplet kommer från Shape Up. Tänk dig att du ska bjuda några vänner på middag om ett par veckor. Stega dig
        igenom förberedelserna och se hur punkten klättrar genom Utforskar, passerar Krönet och fortsätter ner genom
        Genomför.
      </p>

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
        Lägg märke till hur det känns. Till vänster går det inte att säga hur långt du har kvar, för du vet ännu inte vad du
        ska laga. Vid Krönet vänder det: du ser varje steg som återstår och kan till och med räkna ut hur lång tid de tar.
      </p>
    </section>

    <section>
      <h2>Vad en Hill chart visar</h2>
      <dl class="halvor">
        <div>
          <dt>Utforskar</dt>
          <dd>Den vänstra halvan. Du vet ännu inte riktigt hur Scopen ska lösas, så du tänker, provar och tar reda på saker.</dd>
        </div>
        <div>
          <dt>Krönet</dt>
          <dd>Kullens högsta punkt, mitt emellan. Allt det okända är löst och du ser hela vägen fram till målet.</dd>
        </div>
        <div>
          <dt>Genomför</dt>
          <dd>Den högra halvan. Det som återstår är känt arbete. Det kan ta tid, men det bjuder sällan på överraskningar.</dd>
        </div>
      </dl>

      <h3>Osäkerhet, inte procent</h3>
      <p>
        En Scopes Läge säger hur mycket osäkerhet som finns kvar, inte hur stor del av arbetet som är gjort. En Scope långt
        till vänster kan ha mycket arbete bakom sig och ändå ha en svår fråga kvar. Därför är kullen ingen förloppsindikator.
        Den visar var det fortfarande är oklart, så att ni kan prata om just det.
      </p>

      <h3>Varför listor och uppskattningar inte räcker</h3>
      <p>
        En lista med uppgifter visar bara det du redan vet om. När arbetet väl börjar dyker nya uppgifter upp, så listan kan
        växa samtidigt som du kommer framåt. Att bocka av uppgifter säger därför lite om hur mycket som är kvar.
      </p>
      <p>
        En tidsuppskattning ser likadan ut oavsett om det gäller något ni har gjort många gånger förut eller något ingen i
        teamet har provat. Den första håller oftast. Den andra kan dra iväg, och det syns inte på siffran.
      </p>

      <p class="kalla">
        Läs mer i Shape Up, kapitel 13:
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.uppgifterSomInteFinns)} target="_blank" rel="noopener">uppgifterna som inte finns än</a>,
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.uppskattningar)} target="_blank" rel="noopener">uppskattningar visar inte osäkerhet</a>
        och
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.enKulle)} target="_blank" rel="noopener">arbete är som en kulle</a>
        (på engelska).
      </p>
    </section>
  </article>
</div>

<style>
  article {
    max-width: 720px;
  }
  .ingress {
    margin-top: 16px;
    font-size: 18px;
    line-height: 1.5;
    color: var(--mid);
  }
  section {
    margin-top: 48px;
  }
  h2 {
    font: 600 24px/1.2 Barlow, system-ui, sans-serif;
    scroll-margin-top: 72px;
  }
  h3 {
    margin-top: 28px;
    font: 600 18px/1.3 Barlow, system-ui, sans-serif;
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
  .halvor {
    margin-top: 16px;
    display: grid;
    gap: 12px;
  }
  .halvor div {
    padding: 12px 16px;
    border-left: 2px solid var(--line);
  }
  dt {
    font-weight: 600;
  }
  dd {
    margin: 4px 0 0;
    color: var(--mid);
    line-height: 1.5;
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
  }
</style>
