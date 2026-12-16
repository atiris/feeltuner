<script lang="ts">
  import pkg from '../../package.json';
  import AiSettings from './AiSettings.svelte';
  import DataSettings from './DataSettings.svelte';
  import { dock } from './dock-state.svelte';
  import { openFirstRun } from './first-run.svelte';
  import { t } from './i18n.svelte';
  import LookSettings from './LookSettings.svelte';
  import Profiles from './Profiles.svelte';
  import RelaySettings from './RelaySettings.svelte';
  import ShareSettings from './ShareSettings.svelte';
  import SoundSettings from './SoundSettings.svelte';
  import { routeHref } from './routes';
  import { isGuest } from './session.svelte';

  const ISSUES = 'https://github.com/atiris/feeltuner/issues';
</script>

<LookSettings />
{#if !isGuest()}
  <details class="fold" data-testid="fold-sound">
    <summary>{t('settings.fold.sound')}</summary>
    <SoundSettings />
    <AiSettings />
  </details>
  {#if !dock.kids}
    <details class="fold" data-testid="fold-share">
      <summary>{t('settings.fold.share')}</summary>
      <ShareSettings />
      <RelaySettings />
    </details>
  {/if}
  <details class="fold" data-testid="fold-people">
    <summary>{t('settings.fold.people')}</summary>
    <Profiles />
  </details>
  {#if !dock.kids}
    <details class="fold" data-testid="fold-data">
      <summary>{t('settings.fold.data')}</summary>
      <DataSettings />
    </details>
  {/if}
{:else}
  <Profiles />
{/if}

{#if !isGuest()}
  <section class="block" data-testid="help-settings" aria-labelledby="help-title">
    <h3 id="help-title">{t('nav.help')}</h3>
    <p><a href={routeHref('help')}>{t('nav.help')}</a></p>
    <p><button type="button" class="link" onclick={openFirstRun}>{t('settings.welcome')}</button></p>
  </section>
{/if}

<section class="block" data-testid="about" aria-labelledby="about-title">
  <h3 id="about-title">{t('settings.about')}</h3>
  <dl>
    <dt>{t('settings.about.version')}</dt>
    <dd>{pkg.version}</dd>
    <dt>{t('settings.about.license')}</dt>
    <dd>{t('settings.about.licenseText')}</dd>
  </dl>
  <p><a href={ISSUES} target="_blank" rel="noopener noreferrer">{t('settings.about.issues')}</a></p>
</section>

<style>
  .fold {
    margin-top: 1.2rem;
    border-top: 1px solid rgb(255 255 255 / 0.14);
  }
  .fold summary {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    font-size: var(--fs-2);
    font-weight: 600;
    cursor: pointer;
  }
  .block {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 1.4rem;
  }
  h3 {
    margin: 0;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  p,
  dd {
    margin: 0;
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.2rem 1rem;
    margin: 0;
    font-size: var(--fs-0);
  }
  dt {
    color: var(--text-dim);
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
</style>
