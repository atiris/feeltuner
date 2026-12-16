<script lang="ts">
  import { currentRoute } from './router.svelte';
  import { routeHref, shortcutRoute, type Route } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import CanvasLayer from './CanvasLayer.svelte';
  import Dock from './Dock.svelte';
  import FirstRun from './FirstRun.svelte';
  import { firstRun } from './first-run.svelte';
  import ProfileSwitcher from './ProfileSwitcher.svelte';
  import { switcher } from './profile-state.svelte';
  import { isGuest, session } from './session.svelte';
  import { startNews } from './people-news.svelte';
  import { scheduleReminders } from './reminder';
  import { loadSound } from './sound';
  import RewardMoment from './RewardMoment.svelte';
  import Toast from './Toast.svelte';

  import { onMount, type Component } from 'svelte';

  /** Views load on first visit, so the initial bundle only holds the shell. */
  const views: Record<Route, () => Promise<{ default: Component }>> = {
    '': () => import('./Home.svelte'),
    tune: () => import('./Tune.svelte'),
    sandbox: () => import('./Sandbox.svelte'),
    lab: () => import('./Lab.svelte'),
    log: () => import('./QuickLog.svelte'),
    body: () => import('./BodyNow.svelte'),
    intimate: () => import('./Intimate.svelte'),
    people: () => import('./People.svelte'),
    journal: () => import('./Journal.svelte'),
    help: () => import('./Help.svelte'),
    city: () => import('./City.svelte'),
    collection: () => import('./Collection.svelte'),
    settings: () => import('./Settings.svelte'),
  };

  onMount(() => {
    void loadSound();
    void scheduleReminders();
    return startNews();
  });

  /** Desktop letter shortcuts; never while typing or while a modal sheet is open (Esc closes those). */
  function shortcut(e: KeyboardEvent): void {
    const to = e.repeat ? null : shortcutRoute(e);
    if (to === null) return;
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el?.closest('input, textarea, select, [contenteditable]') || document.querySelector('[aria-modal="true"]')) return;
    e.preventDefault();
    location.hash = routeHref(to);
  }

  const titleKey: Record<Route, MessageKey> = {
    '': 'nav.home',
    tune: 'nav.tune',
    log: 'nav.log',
    body: 'nav.body',
    journal: 'nav.journal',
    city: 'nav.city',
    sandbox: 'nav.sandbox',
    settings: 'nav.settings',
    help: 'nav.help',
    lab: 'lab.title',
    intimate: 'intimate.title',
    people: 'people.title',
    collection: 'nav.collection',
  };
</script>

<svelte:window onkeydown={shortcut} />

<CanvasLayer />

<div class="ui" class:veiled={firstRun.open}>
  <!-- The name and tagline greet on home; other views start with their own title. -->
  <header class:compact={currentRoute() !== ''}>
    <h1 class:sr-only={currentRoute() !== ''}>{t('app.name')}</h1>
    {#if currentRoute() === ''}<p class="tagline">{t('app.tagline')}</p>{/if}
    {#if isGuest()}<p class="guest" data-testid="guest-banner">{t('guest.banner')}</p>{/if}
  </header>

  <!-- A profile switch rebuilds the views so none keeps the previous profile's data.
       The welcome shows its own pond on the bare canvas, so no view runs behind it
       and the shell is veiled. -->
  {#if !firstRun.open}
  {#key session.profile.id}
  {#if currentRoute() === 'tune' || currentRoute() === 'sandbox'}
    {#await views[currentRoute()]() then { default: View }}
      <View />
    {/await}
  {:else}
    <main data-route={currentRoute() || 'home'}>
      <h2 class:sr-only={currentRoute() === ''}>{t(titleKey[currentRoute()])}</h2>
      {#await views[currentRoute()]() then { default: View }}
        <View />
      {/await}
    </main>
  {/if}
  {/key}
  {/if}
</div>

{#if currentRoute() !== 'lab' && !firstRun.open}
  <Dock />
{/if}
<Toast />
<RewardMoment />
{#if switcher.open && !isGuest()}
  <ProfileSwitcher />
{/if}
{#if firstRun.open}
  <FirstRun />
{/if}

<style>
  .ui {
    position: relative;
    z-index: 1;
    min-height: 100dvh;
    display: flex;
    flex-direction: column;
    padding: var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left);
  }
  .ui.veiled {
    visibility: hidden;
  }
  header,
  main {
    padding: var(--space);
  }
  header.compact {
    padding-bottom: 0;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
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
  .guest {
    margin: 0.4rem 0 0;
    font-size: var(--fs-0);
    color: var(--c-calm);
  }
  .tagline {
    margin: 0;
    color: var(--text-dim);
  }
  main {
    flex: 1;
    /* Room for the docked drop below the content. */
    padding-bottom: 9rem;
  }
  /* Home's pond takes the room left between its prompt and the drop. */
  main[data-route='home'] {
    display: flex;
    flex-direction: column;
  }
  /* Desktop: flows sit in a centred column, the city map uses the full width. */
  @media (min-width: 900px) {
    header,
    main {
      width: 100%;
      max-width: 48rem;
      margin-inline: auto;
    }
    .ui:has(main[data-route='city']) header,
    main[data-route='city'] {
      max-width: 80rem;
    }
  }
</style>
