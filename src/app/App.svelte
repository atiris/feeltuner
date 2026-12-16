<script lang="ts">
  import { currentJournalTab, currentRoute, currentVisit, openRoute } from './router.svelte';
  import { routeHref, shortcutRoute, type Route } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import CanvasLayer from './CanvasLayer.svelte';
  import Dock from './Dock.svelte';
  import FirstRun from './FirstRun.svelte';
  import { firstRun } from './first-run.svelte';
  import ProfileSwitcher from './ProfileSwitcher.svelte';
  import { switcher } from './profile-state.svelte';
  import { lock, startAutoLock, unlock } from './lock-state.svelte';
  import PinPad from './PinPad.svelte';
  import { isGuest, session } from './session.svelte';
  import { getDb } from '../data/db';
  import { protectStorage } from '../data/keep';
  import { startNews } from './people-news.svelte';
  import { scheduleReminders } from './reminder';
  import { loadSound } from './sound';
  import RewardMoment from './RewardMoment.svelte';
  import MistyNotice from './MistyNotice.svelte';
  import Toast from './Toast.svelte';
  import ScrollThumb from './ScrollThumb.svelte';

  import DropDot from './DropDot.svelte';
  import { composer, openComposer } from './composer-state.svelte';
  import { onMount, tick, type Component } from 'svelte';

  /** Views load on first visit, so the initial bundle only holds the shell. */
  const views: Record<Route, () => Promise<{ default: Component }>> = {
    '': () => import('./Home.svelte'),
    sandbox: () => import('./Sandbox.svelte'),
    lab: () => import('./Lab.svelte'),
    intimate: () => import('./Intimate.svelte'),
    people: () => import('./People.svelte'),
    journal: () => import('./Journal.svelte'),
    help: () => import('./Help.svelte'),
    me: () => import('./Me.svelte'),
    collection: () => import('./Collection.svelte'),
    settings: () => import('./Settings.svelte'),
  };

  /** A view change moves focus to the new view's heading and names the document after it. */
  let landed = false;
  $effect(() => {
    const route = currentRoute();
    document.title = route === '' ? t('app.name') : `${t(titleKey[route])} · ${t('app.name')}`;
    if (!landed) {
      landed = true;
      return;
    }
    void tick().then(() => document.querySelector<HTMLElement>('main h2')?.focus({ preventScroll: true }));
  });

  onMount(() => {
    void loadSound();
    // Once there is a journal, ask the browser not to evict it (a quiet request in most browsers).
    void getDb()
      .then(async (db) => ((await db.count('entries')) > 0 ? protectStorage() : undefined))
      .catch(() => {});
    void scheduleReminders();
    const stopLock = startAutoLock();
    const stopNews = startNews();
    return () => {
      stopLock();
      stopNews();
    };
  });

  /** Desktop letter shortcuts; never while typing or while a modal sheet is open (Esc closes those). */
  function shortcut(e: KeyboardEvent): void {
    if (lock.locked) return;
    const plain = !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey;
    const compose = plain && e.key.toLowerCase() === 'n' && currentRoute() !== 'lab' && !firstRun.open;
    const to = e.repeat ? null : shortcutRoute(e);
    if (to === null && !compose) return;
    const el = e.target instanceof HTMLElement ? e.target : null;
    if (el?.closest('input, textarea, select, [contenteditable]') || document.querySelector('[aria-modal="true"]')) return;
    e.preventDefault();
    if (to === null) openComposer();
    else openRoute(to);
  }

  const titleKey: Record<Route, MessageKey> = {
    '': 'nav.home',
    journal: 'nav.journal',
    me: 'nav.me',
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
<ScrollThumb />

<div class="ui" class:veiled={firstRun.open || lock.locked} class:composing={composer.open} inert={composer.open}>
  <!-- The name and tagline greet on home; other views start with their own title. -->
  <header class:compact={currentRoute() !== ''}>
    {#if currentRoute() !== ''}
      <a class="home" href={routeHref('')} data-testid="home-link"><DropDot concepts={['calm']} size={18} />{t('nav.home')}</a>
    {/if}
    <h1 class:sr-only={currentRoute() !== ''}>{t('app.name')}</h1>
    {#if currentRoute() === ''}<p class="tagline">{t('app.tagline')}</p>{/if}
    {#if isGuest()}<p class="guest" data-testid="guest-banner">{t('guest.banner')}</p>{/if}
  </header>

  <!-- A profile switch rebuilds the views so none keeps the previous profile's data.
       The welcome shows its own pond on the bare canvas, so no view runs behind it
       and the shell is veiled. -->
  {#if !firstRun.open && !lock.locked}
  {#key `${session.profile.id}:${currentVisit()}`}
  <main data-route={currentRoute() || 'home'} data-tab={currentRoute() === 'journal' ? currentJournalTab() : undefined}>
    <h2 tabindex="-1" class:sr-only={currentRoute() === '' || currentRoute() === 'sandbox'}>{t(titleKey[currentRoute()])}</h2>
    {#await views[currentRoute()]() then { default: View }}
      <View />
    {/await}
  </main>
  {/key}
  {/if}
</div>

{#if currentRoute() !== 'lab' && !firstRun.open && !lock.locked}
  <Dock />
  {#if composer.open}
    {#await import('./Composer.svelte') then { default: Composer }}
      <Composer />
    {/await}
  {/if}
{/if}
<MistyNotice />
<Toast />
<RewardMoment />
{#if lock.locked && !switcher.open}
  <!-- The lock cannot be dismissed: the right PIN or another profile ends it. -->
  <PinPad
    title={t('lock.title')}
    lockOf={session.profile.id}
    submit={unlock}
    alt={{ label: t('lock.switch'), action: () => (switcher.open = true) }}
    onclose={() => {}}
  />
{/if}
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
  /* The view fades out under the composer, so nothing of it sits behind the picker. */
  .ui.composing {
    opacity: 0;
    transition: opacity var(--dur-base) var(--ease-out);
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
  .home {
    display: inline-flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
    padding-right: 0.6rem;
    color: var(--text-dim);
    text-decoration: none;
  }
  .home:hover,
  .home:focus-visible {
    color: var(--text);
  }
  h2:focus {
    outline: none;
  }
  main {
    flex: 1;
    /* Room for the docked drop below the content. */
    padding-bottom: 9rem;
  }
  /* Home's city takes the room left between its prompt and the drop. */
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
    .ui:has(main[data-tab='city']) header,
    main[data-tab='city'] {
      max-width: 80rem;
    }
  }
</style>
