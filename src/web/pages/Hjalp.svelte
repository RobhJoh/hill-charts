<script lang="ts">
  // Hjälp: what a Hill chart is and how it is used, in Swedish and in our own
  // words, after Shape Up chapter 13. The prose lives here; the dinner stages,
  // the stepping and the example Scopes come from lib/hjalp.ts, the section anchors from
  // lib/links.ts. Both charts are the real Hill chart, read-only (no `onflytta`), and
  // marked as examples. Public page: no names, customers or internal links.
  import { STILLA_EFTER_DAGAR } from "../../core/index.js";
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
  import { tema } from "../lib/tema.svelte.js";

  const nu = new Date();
  /** The invented Scopes on the Läsa diagrammet chart. */
  const exempel = exempelScopes(nu);
  let steg = $state(0);
  const först = $derived(steg === 0);
  const sist = $derived(steg === MIDDAGEN.length - 1);
  const aktuellt = $derived(MIDDAGEN[steg]!);

  /** The dinner as one Scope on the chart. */
  const middagen = $derived([middagScope(aktuellt.läge, nu)]);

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

    <section>
      <h2 id={ANKARE.läsaDiagrammet}>Läsa diagrammet</h2>
      <p>
        Så här ser en Hill chart ut på ett Projekt i Apogee. Scopes och siffror nedan är påhittade, för att visa hur
        diagrammet läses.
      </p>

      <figure>
        <figcaption class="cap">Exempel</figcaption>
        <div class="chart">
          <HillChart namn="Ett påhittat Projekt, ett exempel" scopes={exempel} tema={tema.nu} {nu} />
        </div>
      </figure>

      <h3>Läge</h3>
      <p>
        Varje punkt är en Scope, och var den står på kullen är dess Läge. Läge 0 är början av Utforskar, Krönet ligger
        mitt på vid Läge 50 och Läge 100 är slutet av Genomför, där Scopen har nått målet. Scopens Ägare flyttar den när
        läget ändras.
      </p>

      <h3>Färgen</h3>
      <p>
        En Scopes färg följer dess Läge och går från början till mål, så att du med en blick ser vilka som är kvar i
        Utforskar och vilka som är på väg ner mot målet. Färgen sätts aldrig för hand och betyder inget annat än var
        Scopen står. Punkter som nyss har flyttats lyser lite större.
      </p>

      <h3>Stilla</h3>
      <p>
        En Scope som inte har flyttats på mer än {STILLA_EFTER_DAGAR} dagar är Stilla. Diagrammet visar då hur många dagar
        den har stått still, som för Import av gamla data i exemplet. Det är en signal att prata om Scopen, inte en anklagelse.
        Läs mer under <a href={hjälpHref(ANKARE.stilla)}>Stilla</a>.
      </p>

      <h3>Avslutat</h3>
      <p>
        Ett Projekt är Avslutat när alla dess Scopes står på Läge 100. Det följer bara Läge: ingen markerar ett Projekt som
        Avslutat. Flyttas en Scope tillbaka från Läge 100, eller läggs en ny Scope till, är Projektet inte längre Avslutat.
      </p>

      <h3>Appetit</h3>
      <p>
        Appetit är den tid ett Projekt har fått, från Startdatum till Slutdatum. Den är en budget, inte en uppskattning.
        Tiden ligger fast och det som får ge sig är omfånget: hellre en mindre lösning i tid än en större som drar över.
      </p>

      <h3>Över tid</h3>
      <p>
        Ett Projekt är Över tid när Slutdatum har passerat utan att det är Avslutat. Det blir inte Avslutat av att tiden
        går ut. Då är frågan vad som kan strykas, inte hur mycket mer tid som behövs.
      </p>
      <p class="kalla">
        Läs mer i Shape Up, kapitel 13:
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.scopesPåKullen)} target="_blank" rel="noopener">Scopes på kullen</a>
        (på engelska).
      </p>
    </section>

    <section>
      <h2>Välja Läge</h2>
      <p>
        En Scopes Läge är din bedömning av hur mycket som fortfarande är okänt. Utgå från vad du vet, inte från hur mycket
        tid du har lagt ner. På Utforskar finns tre steg att känna igen:
      </p>
      <ol class="lista">
        <li>
          <strong>Du har tänkt igenom det.</strong> Du har en idé om hur Scopen kan lösas, men den är inte prövad. Punkten står
          en bit in på Utforskar.
        </li>
        <li>
          <strong>Du har provat angreppssättet.</strong> Du har byggt tillräckligt för att se att idén håller, men det finns
          frågor kvar. Punkten står en bra bit upp mot Krönet.
        </li>
        <li>
          <strong>Du har byggt bort det okända.</strong> Det som var oklart är löst på riktigt, inte bara i huvudet. Nu hör
          punkten hemma vid Krönet.
        </li>
      </ol>
      <p>
        En Scope som flyttas till Krönet för tidigt brukar glida tillbaka, när det visar sig att något ändå var oklart. Är du
        osäker, låt punkten stå kvar på Utforskar tills det svåra faktiskt är gjort. På Genomför flyttar du den sedan i takt
        med att jobbet blir gjort, ända ner till Läge 100 när det sista är gjort.
      </p>
      <p class="kalla">
        Läs mer i Shape Up, kapitel 13:
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.byggDigUppför)} target="_blank" rel="noopener">bygg dig upp för kullen</a>
        (på engelska).
      </p>
    </section>

    <section>
      <h2 id={ANKARE.stilla}>Stilla</h2>
      <p>
        En Scope är Stilla när dess Läge inte har ändrats på mer än {STILLA_EFTER_DAGAR} dagar. Apogee markerar den på Hill
        chart och räknar den i översikten. En Scope på Läge 100, eller som hör till ett Avslutat Projekt, är aldrig Stilla.
      </p>
      <p>
        Se en Stilla Scope som en uppräckt hand. Det är svårt att säga att man inte vet hur man ska komma vidare, och ofta
        märks det inte förrän sent. Kullen visar det ändå, utan att någon behöver säga något.
      </p>
      <p class="betona">Prata om arbetet, inte om personen.</p>
      <p>
        Frågan är vad som håller Scopen kvar, inte vem som borde ha gjort mer. Kanske behövs ett beslut, hjälp från någon som
        kan området, eller mer tid att utforska.
      </p>
      <p>
        Ibland står en Scope still för att den egentligen rymmer flera Scopes. Då kan det hjälpa att dela upp den i mindre
        Scopes, så att var och en kan röra sig för sig och det syns vilken som är svår.
      </p>
      <p class="kalla">
        Läs mer i Shape Up, kapitel 13:
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.ingenSägerJagVetInte)} target="_blank" rel="noopener">ingen säger ”jag vet inte”</a>
        och
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.delaOmScopes)} target="_blank" rel="noopener">när Scopes behöver delas om</a>
        (på engelska).
      </p>
    </section>

    <section>
      <h2>Hitta och ordna Scopes</h2>
      <p>
        En Scope samlar arbete i Projektet som hänger ihop och kan nå Läge 100 på egen hand. Ordningen ni tar dem i avgör
        när det okända kommer fram, så välj den med omsorg:
      </p>
      <ul class="lista">
        <li><strong>Börja med det mest grundläggande.</strong> Den Scope som annat bygger på kommer först.</li>
        <li>
          <strong>Ta det mest riskfyllda genom Utforskar först.</strong> Det som kan överraska ska överraska tidigt, medan
          det finns tid att ändra sig.
        </li>
        <li>
          <strong>Välj hellre små och nya Scopes.</strong> En liten Scope når snabbt målet och visar rörelse. En Scope som
          är ny för teamet är där det okända finns.
        </li>
        <li>
          <strong>Spara rutinarbetet till sist.</strong> Det ni har gjort många gånger förut bjuder sällan på överraskningar.
        </li>
      </ul>
      <p class="kalla">
        Läs mer i Shape Up, kapitel 13:
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.rättOrdning)} target="_blank" rel="noopener">lös saker i rätt ordning</a>
        (på engelska).
      </p>
    </section>

    <section>
      <h2>Redigera</h2>
      <p>
        Flytta en Scope genom att dra dess punkt längs kullen, med musen på datorn eller med fingret på mobilen. Det fungerar
        likadant i en Hill chart som är inbäddad i Notion. Du kan också gå till punkten med tangentbordet och flytta den med
        piltangenterna.
      </p>
      <h3>Signatur</h3>
      <p>
        Första gången du ändrar något frågar Apogee vem du är. Det är din Signatur, och den gör att varje Uppdatering visar
        vem som gjorde den. Det är ingen inloggning. Signaturen sparas i webbläsaren du använder, så i Notion kan du behöva
        välja den en gång till.
      </p>
      <h3>Historik, Ångra och Återställning</h3>
      <p>
        Historik sparar varje Uppdatering, från den äldsta till den senaste, och ingenting tas någonsin bort ur den. Du hittar
        den på Projektets sida. Därför går det att rätta misstag:
      </p>
      <ul class="lista">
        <li>
          <strong>Ångra</strong> tar tillbaka en enda Uppdatering och låter de senare stå kvar. Det går inte om något den
          ändrade har ändrats igen efteråt.
        </li>
        <li>
          <strong>Återställning</strong> sätter tillbaka hela Hill chart som den såg ut efter en tidigare Uppdatering. Välj
          Visa på en rad i Historik och sedan Återställ hit.
        </li>
      </ul>
      <p>Även Ångra och Återställning blir Uppdateringar, så du kan redigera utan oro.</p>
      <p class="kalla">
        Läs mer i Shape Up, kapitel 13:
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.statusUtanAttFråga)} target="_blank" rel="noopener">status utan att fråga</a>
        (på engelska).
      </p>
    </section>

    <section>
      <h2 id={ANKARE.såAnvänderViDen}>Så använder vi den</h2>
      <p>Hill chart är till för att teamet ska prata om rätt saker. Så här använder vi den:</p>
      <ul class="lista">
        <li>
          <strong>Uppdatera dina Scopes före produktmötet.</strong> Varje Ägare flyttar sina punkter, så att mötet utgår från
          en aktuell bild.
        </li>
        <li>
          <strong>Prata om de Scopes som är Stilla.</strong> Fråga vad som behövs för att de ska röra sig: ett beslut, hjälp,
          eller att dela upp dem.
        </li>
        <li>
          <strong>Gör mindre i stället för att förlänga tiden.</strong> Ett Projekts Appetit är en fast tid, inte en
          uppskattning. Ryms inte allt, välj bort eller förenkla det som betyder minst, hellre än att flytta slutet.
        </li>
      </ul>
      <p class="kalla">
        Läs mer i Shape Up, kapitel 13:
        <a href={shapeUpHref(SHAPE_UP_AVSNITT.statusUtanAttFråga)} target="_blank" rel="noopener">status utan att fråga</a>
        (på engelska).
      </p>
    </section>
  </article>
</div>

<style>
  article {
    max-width: 720px;
  }
  /* DESIGN.md: Ingress, Prosa-rubrik (h2), Title (h3) and Prosa (p). */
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
  }
</style>
