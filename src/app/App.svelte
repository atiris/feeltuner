<script lang="ts">
  import { currentRoute } from './router.svelte';
  import { routeHref, type Route } from './routes';
  import { t, type MessageKey } from './i18n.svelte';
  import AiSettings from './AiSettings.svelte';
  import CanvasLayer from './CanvasLayer.svelte';
  import City from './City.svelte';
  import BodyNow from './BodyNow.svelte';
  import Dock from './Dock.svelte';
  import FirstRun from './FirstRun.svelte';
  import { firstRun, openFirstRun } from './first-run.svelte';
  import Help from './Help.svelte';
  import { dock } from './dock-state.svelte';
  import Intimate from './Intimate.svelte';
  import Journal from './Journal.svelte';
  import Lab from './Lab.svelte';
  import People from './People.svelte';
  import ProfileSwitcher from './ProfileSwitcher.svelte';
  import Profiles from './Profiles.svelte';
  import { switcher } from './profile-state.svelte';
  import { isGuest, session } from './session.svelte';
  import QuickLog from './QuickLog.svelte';
  import Sandbox from './Sandbox.svelte';
  import ShareSettings from './ShareSettings.svelte';
  import SoundSettings from './SoundSettings.svelte';
  import { loadSound } from './sound';
  import Toast from './Toast.svelte';
  import Tune from './Tune.svelte';

  import { onMount } from 'svelte';

  onMount(() => void loadSound());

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
  };
</script>

<CanvasLayer />

<div class="ui">
  <header>
    <h1>{t('app.name')}</h1>
    <p class="tagline">{t('app.tagline')}</p>
    {#if isGuest()}<p class="guest" data-testid="guest-banner">{t('guest.banner')}</p>{/if}
  </header>

  <!-- A profile switch rebuilds the views so none keeps the previous profile's data. -->
  {#key session.profile.id}
  {#if currentRoute() === 'tune'}
    <Tune />
  {:else if currentRoute() === 'sandbox'}
    <Sandbox />
  {:else}
    <main data-route={currentRoute() || 'home'}>
      <h2>{t(titleKey[currentRoute()])}</h2>
      {#if currentRoute() === 'lab'}
        <Lab />
      {:else if currentRoute() === 'log'}
        <QuickLog />
      {:else if currentRoute() === 'body'}
        <BodyNow />
      {:else if currentRoute() === 'intimate'}
        <Intimate />
      {:else if currentRoute() === 'people'}
        <People />
      {:else if currentRoute() === 'journal'}
        <Journal />
      {:else if currentRoute() === 'help'}
        <Help />
      {:else if currentRoute() === 'city'}
        <City />
      {:else if currentRoute() === 'settings'}
        <p><a href={routeHref('help')}>{t('nav.help')}</a></p>
        <p><button class="link" onclick={openFirstRun}>{t('settings.welcome')}</button></p>
        {#if !isGuest()}<AiSettings />{/if}
        <SoundSettings />
        {#if !isGuest() && !dock.kids}<ShareSettings />{/if}
        <Profiles />
      {:else}
        <p class="empty">{t('shell.comingSoon')}</p>
      {/if}
    </main>
  {/if}
  {/key}
</div>

{#if currentRoute() !== 'lab'}
  <Dock />
{/if}
<Toast />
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
  .link {
    font: inherit;
    color: var(--text);
    min-height: 2.75rem;
    padding: 0;
    background: none;
    border: 0;
    text-decoration: underline;
    cursor: pointer;
  }
  .guest {
    margin: 0.4rem 0 0;
    font-size: var(--fs-0);
    color: var(--c-calm);
  }
  .tagline,
  .empty {
    margin: 0;
    color: var(--text-dim);
  }
  main {
    flex: 1;
    /* Room for the docked drop below the content. */
    padding-bottom: 9rem;
  }
</style>
