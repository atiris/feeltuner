<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import { districtHistory } from '../domain/districts';
  import { FEATURES, OWNER_ID, type Feature } from '../domain/profile';
  import { changeReminder } from './reminder';
  import { setSound } from './sound';
  import { conceptLabel } from './concept-label';
  import { openFirstRun } from './first-run.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import Profiles from './Profiles.svelte';
  import { chooseFeature, featureOn } from './profile-state.svelte';
  import { routeHref } from './routes';
  import { activeId, isGuest, session } from './session.svelte';
  import { dock } from './dock-state.svelte';

  const ICONS = {
    home: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
    person: 'M12 8m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5 20c0-4 3.2-6 7-6s7 2 7 6',
    tune: 'M4 8h9m4 0h3M4 16h3m4 0h9M16 8m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8 16m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    gem: 'M3 19h18M8 8c-1.6 2-2.5 3.6-2.5 4.8a2.5 2.5 0 0 0 5 0C10.5 11.6 9.6 10 8 8zM16 5c-1.6 2-2.5 3.6-2.5 4.8a2.5 2.5 0 0 0 5 0C18.5 8.6 17.6 7 16 5z',
    gear: 'M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
    help: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17v.01',
  };

  const name = $derived(session.profile.id === OWNER_ID && !session.profile.name ? t('profiles.me') : session.profile.name);

  /** What the journal says about the profile: entries, the feelings logged most, the district it stands in. */
  let about = $state<{ count: number; frequent: string[]; district: string | null } | null>(null);

  onMount(() => {
    void (async () => {
      try {
        const entries = await listEntries(await getDb(), activeId());
        const counts = new Map<string, number>();
        for (const e of entries) for (const f of e.feelings) counts.set(f.conceptId, (counts.get(f.conceptId) ?? 0) + 1);
        const frequent = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
        const days = districtHistory(entries, Date.now()).days;
        about = { count: entries.length, frequent, district: days.at(-1)?.district ?? null };
      } catch {
        about = { count: 0, frequent: [], district: null };
      }
    })();
  });

  const districtName = (id: string): string => t(`district.${id}.${dock.kids ? 'kidName' : 'name'}` as MessageKey);

  /** Turning a feature off also silences what runs by itself. */
  async function setFeature(feature: Feature, on: boolean): Promise<void> {
    await chooseFeature(feature, on);
    if (on) return;
    if (feature === 'sound') await setSound({ enabled: false });
    if (feature === 'reminders') await changeReminder(activeId(), null);
  }
</script>

<header class="who glass-card" data-testid="me-header">
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS.person} /></svg>
  <strong>{name}</strong>
</header>

{#snippet icon(path: string)}
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
{/snippet}

{#if !isGuest()}
  <details class="row glass-card" data-testid="me-about">
    <summary>{@render icon(ICONS.home)}{t('me.about')}</summary>
    {#if about}
      <dl>
        <dt>{t('me.about.entries')}</dt>
        <dd>{about.count}</dd>
        {#if about.frequent.length}
          <dt>{t('me.about.frequent')}</dt>
          <dd>{about.frequent.map((id) => conceptLabel(id)).join(', ')}</dd>
        {/if}
        {#if about.district}
          <dt>{t('me.about.district')}</dt>
          <dd>{districtName(about.district)}</dd>
        {/if}
      </dl>
    {/if}
  </details>
{/if}

<details class="row glass-card" data-testid="me-profile">
  <summary>{@render icon(ICONS.person)}{t('me.profile')}</summary>
  <Profiles />
</details>

{#if !isGuest()}
  <details class="row glass-card" data-testid="me-tuning">
    <summary>{@render icon(ICONS.tune)}{t('me.tuning')}</summary>
    <p class="muted">{t('me.tuning.hint')}</p>
    {#each FEATURES as feature (feature)}
      <div class="switch">
        <span>{t(`me.feature.${feature}` as MessageKey)}</span>
        <LiquidToggle
          checked={featureOn(feature)}
          label={t(`me.feature.${feature}` as MessageKey)}
          onchange={(on) => void setFeature(feature, on)}
        />
      </div>
    {/each}
  </details>

  <a class="row glass-card link" href={routeHref('collection')} data-testid="me-collection">{@render icon(ICONS.gem)}{t('nav.collection')}</a>
  <a class="row glass-card link" href={routeHref('settings')} data-testid="me-settings">{@render icon(ICONS.gear)}{t('nav.settings')}</a>
  <a class="row glass-card link" href={routeHref('help')} data-testid="me-help">{@render icon(ICONS.help)}{t('nav.help')}</a>
  <button type="button" class="welcome" onclick={openFirstRun}>{t('settings.welcome')}</button>
{/if}

<style>
  .who,
  .row {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    margin-top: 0.8rem;
  }
  .who {
    font-size: var(--fs-2);
  }
  details.row {
    display: block;
  }
  summary,
  .link {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    min-height: 2.75rem;
    font-size: var(--fs-1);
    font-weight: 600;
    cursor: pointer;
    color: var(--text);
    text-decoration: none;
    list-style: none;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  svg {
    width: 1.4rem;
    height: 1.4rem;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 0.3rem 1rem;
    margin: 0.5rem 0;
    font-size: var(--fs-0);
  }
  dt {
    color: var(--text-dim);
  }
  dd,
  p {
    margin: 0;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .switch {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    min-height: 2.75rem;
  }
  .welcome {
    display: block;
    min-height: 2.75rem;
    margin-top: 0.8rem;
    padding: 0;
    font: inherit;
    color: var(--text-dim);
    background: none;
    border: 0;
    text-decoration: underline;
    cursor: pointer;
  }
</style>
