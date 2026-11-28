<script lang="ts">
  // Inställningar's two pages, Personer and Stilla, as links in place of a
  // crumb. The current one is marked like the header's active page.
  let { aktiv }: { aktiv: "personer" | "stilla" } = $props();
</script>

<nav aria-label="Inställningar">
  <span class="crumbs">Inställningar</span>
  <a href="/installningar/personer" aria-current={aktiv === "personer" ? "page" : undefined}>Personer</a>
  <a href="/installningar/stilla" aria-current={aktiv === "stilla" ? "page" : undefined}>Stilla</a>
</nav>

<style>
  nav {
    display: flex;
    align-items: center;
    gap: 4px 18px;
    flex-wrap: wrap;
    margin-bottom: 6px;
    font-size: 14px;
  }
  .crumbs {
    margin: 0;
  }
  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    color: var(--mid);
    text-decoration: none;
  }
  a:hover {
    color: var(--tx);
  }
  a[aria-current="page"] {
    color: var(--tx);
    box-shadow: inset 0 -2px 0 var(--red);
  }
</style>
