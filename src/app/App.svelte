<script lang="ts">
  import { currentRoute } from './router.svelte';
  import { NAV_ROUTES, routeHref, type Route } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import CanvasLayer from './CanvasLayer.svelte';
  import Lab from './Lab.svelte';

  const titleKey: Record<Route, MessageKey> = {
    '': 'nav.home',
    tune: 'nav.tune',
    journal: 'nav.journal',
    city: 'nav.city',
    sandbox: 'nav.sandbox',
    settings: 'nav.settings',
    help: 'nav.help',
    lab: 'lab.title',
  };
</script>

<CanvasLayer />

<div class="ui">
  <header>
    <h1>{t('app.name')}</h1>
    <p class="tagline">{t('app.tagline')}</p>
  </header>

  <main data-route={currentRoute() || 'home'}>
    <h2>{t(titleKey[currentRoute()])}</h2>
    {#if currentRoute() === 'lab'}
      <Lab />
    {:else}
      <p class="empty">{t('shell.comingSoon')}</p>
    {/if}
  </main>

  <nav aria-label={t('app.name')}>
    {#each NAV_ROUTES as r (r)}
      <a href={routeHref(r)} aria-current={currentRoute() === r ? 'page' : undefined}>
        {t(titleKey[r])}
      </a>
    {/each}
  </nav>
</div>

<style>
  .ui {
    position: relative;
    z-index: 1;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    padding: var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left);
  }
  header,
  main {
    padding: var(--space);
  }
  h1 {
    margin: 0;
    font-size: var(--fs-3);
    font-weight: 650;
    letter-spacing: -0.02em;
  }
  h2 {
    margin: 0 0 0.25rem;
    font-size: var(--fs-2);
    font-weight: 600;
  }
  .tagline,
  .empty {
    margin: 0;
    color: var(--text-dim);
  }
  main {
    flex: 1;
  }
  nav {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem 0.75rem;
    padding: var(--space);
    font-size: var(--fs-0);
  }
  nav a {
    text-decoration: none;
    color: var(--text-dim);
    padding: 0.5rem 0.25rem;
  }
  nav a[aria-current='page'] {
    color: var(--text);
    border-bottom: 2px solid var(--c-calm);
  }
</style>
