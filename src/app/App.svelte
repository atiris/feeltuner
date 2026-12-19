<script lang="ts">
  import { currentArticle, currentRoute, currentTopic, currentVisit, openRoute } from './router.svelte';
  import { articleOf } from './articles.svelte';
  import { newKind, routeHref, shortcutRoute, type Route } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import { isHelpTopic, titleOf } from '../domain/help';
  import CanvasLayer from './CanvasLayer.svelte';
  import Dock from './Dock.svelte';
  import FirstRun from './FirstRun.svelte';
  import { firstRun } from './first-run.svelte';
  import ProfileSwitcher from './ProfileSwitcher.svelte';
  import { switcher, featureOn, roster } from './profile-state.svelte';
  import { OWNER_ID } from '../domain/profile';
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

  import PageHeader from './PageHeader.svelte';
  import { dock } from './dock-state.svelte';
  import { closeComposer, composer, openComposer, syncComposerRoute } from './composer-state.svelte';
  import { onMount, tick, untrack, type Component } from 'svelte';
  import { installPress } from './press';
  import { installRim } from './rim';
  import { currentStage, field, gfx } from './stage.svelte';

  /** A bead menu over Misty's row covers every view but home. */
  const menuOver = $derived(dock.quick !== null && currentRoute() !== '');

  /** Views load on first visit, so the initial bundle only holds the shell. */
  const views: Record<Exclude<Route, 'new'>, () => Promise<{ default: Component }>> = {
    '': () => import('./Home.svelte'),
    sandbox: () => import('./Sandbox.svelte'),
    lab: () => import('./Lab.svelte'),
    people: () => import('./People.svelte'),
    journal: () => import('./Journal.svelte'),
    help: () => import('./Help.svelte'),
    articles: () => import('./ArticlesPage.svelte'),
    talk: () => import('./QuestionGame.svelte'),
    me: () => import('./Me.svelte'),
    collection: () => import('./Collection.svelte'),
    settings: () => import('./Settings.svelte'),
    park: () => import('./ParkThoughts.svelte'),
    compass: () => import('./Compass.svelte'),
    profiles: () => import('./ProfileChooser.svelte'),
    design: () => import('./Design.svelte'),
    body: () => import('./BodyPage.svelte'),
    cycle: () => import('./CyclePage.svelte'),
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
    // A view that put the focus on its own field (the park input) keeps it.
    void tick().then(() => {
      if (document.activeElement?.closest('main')) return;
      document.querySelector<HTMLElement>('header h1')?.focus({ preventScroll: true });
    });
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
    const stopPress = installPress();
    const stopRim = installRim(() => gfx.tier === 'static', {
      pool: (x, y) => field.nearest(x, y, 0),
      show: (fingers) => {
        field.fingers = fingers;
        currentStage()?.touchField();
      },
    });
    return () => {
      stopLock();
      stopNews();
      stopRim();
      stopPress();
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

  // The composer's open state follows the route `#/new`.
  $effect(() => {
    const route = currentRoute();
    const kind = newKind(location.hash);
    untrack(() => syncComposerRoute(route, kind));
  });

  /** The header's place: home asks its question, every other route names itself. */
  const placeKey = (): MessageKey =>
    currentRoute() === ''
      ? featureOn('gentle')
        ? 'home.prompt.kid'
        : 'home.prompt'
      : currentRoute() === 'new'
        ? (`new.title.${composer.kind}` as MessageKey)
        : titleKey[currentRoute()];

  /** Home names whose it is; an unnamed owner is "Me" once there is anyone else on the device. */
  const homeName = $derived(
    isGuest()
      ? ''
      : session.profile.name.trim() || (session.profile.id === OWNER_ID && roster.profiles.length > 1 ? t('profiles.me') : ''),
  );

  /** Personalise the greeting only on the active profile's home page. */
  function placeText(): string {
    if (currentRoute() === '' && homeName) return t('home.prompt.named').replace('{name}', () => homeName);
    return currentRoute() === 'help' && isHelpTopic(currentTopic())
      ? `${t('nav.help')} - ${titleOf(t(`help.${currentTopic()}` as MessageKey))}`
      : currentRoute() === 'articles' && articleOf(currentArticle() ?? '')
        ? `${t('nav.articles')} - ${articleOf(currentArticle() ?? '')?.title}`
        : currentRoute() === 'profiles' ? `${session.profile.name || t('profiles.me')} - ${t('profiles.change')}` : t(placeKey());
  }

  /** Home shows the site's drop; a help topic leads back to all of help, every other route home. */
  function headerBead(): { href: string; label: string; back: boolean; onclick?: (e: MouseEvent) => void } {
    if (currentRoute() === '') return { href: routeHref(''), label: t('app.name'), back: false };
    // The composer's back returns to where it was opened from.
    if (currentRoute() === 'new') {
      return {
        href: routeHref(''),
        label: t('nav.home'),
        back: true,
        onclick: (e) => {
          e.preventDefault();
          closeComposer();
        },
      };
    }
    if (currentRoute() === 'help' && currentTopic()) return { href: routeHref('help'), label: t('helpcenter.all'), back: true };
    if (currentRoute() === 'articles' && currentArticle()) return { href: routeHref('articles'), label: t('articles.all'), back: true };
    return { href: routeHref(''), label: t('nav.home'), back: true };
  }

  const titleKey: Record<Route, MessageKey> = {
    '': 'nav.home',
    journal: 'nav.journal',
    me: 'nav.me',
    sandbox: 'nav.sandbox',
    settings: 'nav.settings',
    help: 'nav.help',
    articles: 'nav.articles',
    talk: 'talk.title',
    lab: 'lab.title',
    people: 'people.title',
    collection: 'nav.collection',
    park: 'park.title',
    compass: 'compass.title',
    profiles: 'profiles.change',
    new: 'composer.label',
    design: 'design.title',
    body: 'new.title.body',
    cycle: 'cycle.title',
  };
</script>

<svelte:window onkeydown={shortcut} />

<CanvasLayer />
<ScrollThumb />

<!-- The header sits above the composer's page too, so `#/new` has the same frame as every route. -->
<div class="head" class:veiled={firstRun.open || lock.locked}>
  <PageHeader
    context={t('app.name')}
    place={placeText()}
    bead={headerBead()}
  />
</div>

<div class="ui" class:veiled={firstRun.open || lock.locked} class:composing={composer.open}>

  <!-- A profile switch rebuilds the views so none keeps the previous profile's data.
       The welcome shows its own pond on the bare canvas, so no view runs behind it
       and the shell is veiled. -->
  {#if !firstRun.open && !lock.locked}
  {#key `${session.profile.id}:${currentVisit()}`}
  <main
    data-route={currentRoute() || 'home'}
    inert={composer.open || menuOver}
    class:menu-over={menuOver}
  >
    {#if isGuest()}<p class="guest" data-testid="guest-banner">{t('guest.banner')}</p>{/if}
    {#if currentRoute() !== 'new'}
      {#await views[currentRoute() as Exclude<Route, 'new'>]() then { default: View }}
        <View />
      {/await}
    {/if}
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
{#if switcher.open}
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
  .head.veiled,
  .ui.veiled {
    visibility: hidden;
  }
  /* The view fades out under the composer, so nothing of it sits behind the picker; and
     under a bead menu off home, which takes the view's place (home makes its own room). */
  main.menu-over,
  .ui.composing main {
    opacity: 0;
    transition: opacity var(--dur-base) var(--ease-out);
  }
  /* The content scrolls between the fixed header and Misty's row, never under them at rest. */
  main {
    flex: 1;
    padding: calc(var(--bead) + 1.75rem) var(--space) 7.5rem;
  }
  .guest {
    margin: 0 0 var(--s-3);
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  /* Home stacks its parts; the drops centre their own column. The profile cards centre themselves. */
  main[data-route='home'],
  main[data-route='profiles'] {
    display: flex;
    flex-direction: column;
  }
  /* Desktop: flows sit in a centred column (--page-w). The padding is outside the header row's width, so the content and the back bead share a left edge. */
  @media (min-width: 900px) {
    main {
      width: 100%;
      max-width: calc(var(--page-w) + 2 * var(--space));
      margin-inline: auto;
    }
  }
</style>
