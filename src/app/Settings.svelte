<script lang="ts">
  import pkg from '../../package.json';
  import AiSettings from './AiSettings.svelte';
  import DropDot from './DropDot.svelte';
  import DataSettings from './DataSettings.svelte';
  import { dock } from './dock-state.svelte';
  import { OWNER_ID } from '../domain/profile';
  import StorageSettings from './StorageSettings.svelte';
  import InstallSettings from './InstallSettings.svelte';
  import { t } from './i18n.svelte';
  import LookSettings from './LookSettings.svelte';
  import { featureOn } from './profile-state.svelte';
  import RelaySettings from './RelaySettings.svelte';
  import ReminderSettings from './ReminderSettings.svelte';
  import ShareSettings from './ShareSettings.svelte';
  import SoundSettings from './SoundSettings.svelte';
  import { isGuest, session } from './session.svelte';
  import { currentSettingsSection } from './router.svelte';
  import type { SettingsSection } from './routes';
  import { tick } from 'svelte';

  const ISSUES = 'https://github.com/atiris/feeltuner/issues';

  /** The block each menu section opens; a section hidden for this profile has none. */
  const SECTION_BLOCK: Record<SettingsSection, string> = {
    look: 'look-settings',
    language: 'language-picker',
    reminders: 'reminder-settings',
    sound: 'sound-settings',
    privacy: 'fold-share',
    data: 'fold-data',
    ai: 'ai-settings',
    install: 'install',
    about: 'about',
  };

  // `#/settings/<section>` unfolds the section's fold and brings it into view.
  $effect(() => {
    const section = currentSettingsSection();
    if (!section) return;
    void tick().then(() => {
      const block = document.querySelector<HTMLElement>(`[data-testid="${SECTION_BLOCK[section]}"]`);
      if (!block) return;
      const fold = block.closest('details');
      if (fold) fold.open = true;
      block.scrollIntoView({ block: 'start' });
    });
  });
</script>

<LookSettings />
{#if !isGuest()}
  <details class="fold glass-card" data-testid="fold-sound">
    <summary><DropDot concepts={['calm']} size={16} />{t('settings.fold.sound')}</summary>
    {#if featureOn('sound')}<SoundSettings />{/if}
    {#if session.profile.kind !== 'child'}
      {#if featureOn('reminders')}<ReminderSettings />{/if}
      <AiSettings />
    {/if}
  </details>
  {#if !dock.kids && featureOn('sharing')}
    <details class="fold glass-card" data-testid="fold-share">
      <summary><DropDot concepts={['affection']} size={16} />{t('settings.fold.share')}</summary>
      <ShareSettings />
      <RelaySettings />
    </details>
  {/if}
  {#if !dock.kids}
    <details class="fold glass-card" data-testid="fold-data">
      <summary><DropDot concepts={['relief']} size={16} />{t('settings.fold.data')}</summary>
      <DataSettings />
      {#if session.profile.id === OWNER_ID}<StorageSettings />{/if}
    </details>
  {/if}
{/if}

{#if !isGuest()}
  <InstallSettings />
{/if}

<section class="block glass-card" data-testid="about" aria-labelledby="about-title">
  <h3 id="about-title"><DropDot concepts={['acceptance']} size={16} />{t('settings.about')}</h3>
  <dl>
    <dt>{t('settings.about.version')}</dt>
    <dd>{pkg.version}</dd>
    <dt>{t('settings.about.license')}</dt>
    <dd>{t('settings.about.licenseText')}</dd>
  </dl>
  <p>{t('settings.about.notTherapy')}</p>
  <p><a href={ISSUES} target="_blank" rel="noopener noreferrer">{t('settings.about.issues')}</a></p>
</section>

<style>
  .fold {
    margin-top: 1.2rem;
  }
  .fold[open] {
    padding-bottom: 1rem;
  }
  .fold summary {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: var(--fs-row);
    font-weight: 600;
    cursor: pointer;
    list-style: none;
  }
  .fold summary::-webkit-details-marker {
    display: none;
  }
  .fold summary::after {
    content: '';
    margin-left: auto;
    width: 0.55rem;
    height: 0.55rem;
    border-right: 2px solid var(--text-dim);
    border-bottom: 2px solid var(--text-dim);
    transform: rotate(45deg);
    transition: transform var(--dur-fast) var(--ease-spring);
  }
  .fold[open] summary::after {
    transform: rotate(225deg);
  }
  .block {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 1.4rem;
  }
  h3 {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    padding-top: 0.8rem;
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
</style>
