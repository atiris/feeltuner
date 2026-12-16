<script lang="ts" module>
  import { getDb } from '../data/db';
  import { getProfile, saveProfile } from '../data/profiles';
  import type { DesiredState } from '../domain/desired';
  import { session } from './session.svelte';

  // TEMP: profile-state.svelte.ts was outside plan 69's Touches; `chooseDesired` moves there as a patchActive call (backlog).
  /** Sets the state the active profile wants to move toward, none with `undefined`. */
  export async function chooseDesired(desired: DesiredState | undefined): Promise<void> {
    session.profile = { ...session.profile, desired };
    try {
      const db = await getDb();
      const stored = (await getProfile(db, session.profile.id)) ?? session.profile;
      await saveProfile(db, { ...stored, desired });
    } catch {
      // Not stored: the choice holds until the page closes.
    }
  }
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { DESIRED_STATES } from '../domain/desired';
  import { listEntries } from '../data/entries';
  import { DEFAULT_COMPASS_DAY, VALUES, VALUES_MAX, cleanValues, toggleValue } from '../domain/compass';
  import { districtHistory } from '../domain/districts';
  import { FEATURES, NEED_CIRCLES, NEED_LINES_MAX, NEED_LINE_MAX, OWNER_ID, type Feature, type NeedCircle } from '../domain/profile';
  import { changeReminder } from './reminder';
  import { setSound } from './sound';
  import { conceptLabel } from './concept-label';
  import { openFirstRun } from './first-run.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import Profiles from './Profiles.svelte';
  import { dayAreasOf, offeredDayAreas } from '../domain/day';
  import { chooseCompassDay, chooseDayArea, chooseFeature, chooseNeedLines, chooseValues, featureOn } from './profile-state.svelte';
  import { activeId, isGuest } from './session.svelte';
  import { dock } from './dock-state.svelte';
  import { CIRCLES, PERSON_NAME_MAX, rolesOf, type Circle } from '../domain/people';
  import { addPerson, loadPeople, people, removePerson, renamePerson } from './people-list.svelte';

  const ICONS = {
    home: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
    person: 'M12 8m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5 20c0-4 3.2-6 7-6s7 2 7 6',
    people: 'M9 8m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3.5 19c0-3.5 2.5-5 5.5-5s5.5 1.5 5.5 5M17 9a2.5 2.5 0 1 0 0-5M17.5 14c2 .3 3.5 1.7 3.5 5',
    tune: 'M4 8h9m4 0h3M4 16h3m4 0h9M16 8m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8 16m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
  };

  let newCircle = $state<Circle>('family');
  let newName = $state('');
  let newRole = $state('other');

  async function addNew(): Promise<void> {
    if (await addPerson(newName, newCircle, newRole)) newName = '';
  }

  const chosenValues = $derived(cleanValues(session.profile.values));
  const dayAreas = $derived(dayAreasOf(session.profile.dayAreas, featureOn('sex')));
  const name = $derived(session.profile.id === OWNER_ID && !session.profile.name ? t('profiles.me') : session.profile.name);

  /** What the journal says about the profile: entries, the feelings logged most, the district it stands in. */
  let about = $state<{ count: number; frequent: string[]; district: string | null } | null>(null);

  /** The menu's "Where I want to get" opens the Me page with that section open (`#/me/desired`). */
  let openDesired = $state(false);
  function followHash(): void {
    openDesired = location.hash === '#/me/desired';
    if (openDesired) requestAnimationFrame(() => document.getElementById('me-desired')?.scrollIntoView({ block: 'start' }));
  }

  onMount(() => {
    followHash();
    addEventListener('hashchange', followHash);
    void loadPeople();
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
    return () => removeEventListener('hashchange', followHash);
  });

  /** The lasting "what I need" lines of a circle as one line per row; copying never sends anything. */
  const linesOf = (c: NeedCircle): string => (session.profile.needLines?.[c] ?? []).join('\n');
  let copied = $state<NeedCircle | null>(null);
  async function copyLines(c: NeedCircle): Promise<void> {
    await navigator.clipboard.writeText(linesOf(c)).catch(() => undefined);
    copied = c;
  }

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
      {#if feature === 'sex' && featureOn(feature) && !session.profile.pin}
        <p class="muted" data-testid="sex-plain">{t('me.feature.sex.plain')}</p>
      {/if}
    {/each}
    <p class="label">{t('me.dayAreas')}</p>
    <p class="muted">{t('me.dayAreas.hint')}</p>
    <div class="chips" data-testid="me-day-areas">
      {#each offeredDayAreas(featureOn('sex')) as area (area)}
        {@const on = dayAreas.includes(area)}
        <button
          type="button"
          class="chip"
          class:on
          aria-pressed={on}
          data-area={area}
          disabled={area === 'overall'}
          onclick={() => void chooseDayArea(area, !on)}>{t(`day.area.${area}` as MessageKey)}</button
        >
      {/each}
    </div>
  </details>

  {#if featureOn('desired')}
    <details class="row glass-card" id="me-desired" data-testid="me-desired" open={openDesired}>
      <summary>{@render icon(ICONS.home)}{t('desired.title')}</summary>
      <p class="muted">{t('desired.hint')}</p>
      <div class="chips">
        {#each [undefined, ...DESIRED_STATES] as id (id ?? 'none')}
          {@const on = session.profile.desired === id}
          <button type="button" class="chip" class:on aria-pressed={on} data-desired={id ?? 'none'} onclick={() => void chooseDesired(id)}
            >{id ? t(`desired.state.${id}`) : t('desired.none')}</button
          >
        {/each}
      </div>
    </details>
  {/if}

  {#if featureOn('compass')}
    <details class="row glass-card" data-testid="me-values">
      <summary>{@render icon(ICONS.tune)}{t('me.values')}</summary>
      <p class="muted">{t('me.values.hint')}</p>
      <div class="chips">
        {#each VALUES as id (id)}
          {@const on = chosenValues.includes(id)}
          <button
            type="button"
            class="chip"
            class:on
            aria-pressed={on}
            data-value={id}
            disabled={!on && chosenValues.length >= VALUES_MAX}
            onclick={() => void chooseValues(toggleValue(chosenValues, id))}>{t(`value.${id}` as MessageKey)}</button
          >
        {/each}
      </div>
      <label class="need">
        <span class="label">{t('me.compassDay')}</span>
        <select data-role="compass-day" value={session.profile.compassDay ?? DEFAULT_COMPASS_DAY} onchange={(e) => void chooseCompassDay(Number(e.currentTarget.value))}>
          {#each [1, 2, 3, 4, 5, 6, 0] as d (d)}
            <option value={d}>{new Date(2024, 0, 7 + d).toLocaleDateString(currentLang(), { weekday: 'long' })}</option>
          {/each}
        </select>
      </label>
      <p class="muted">{t('me.compassDay.hint')}</p>
    </details>
  {/if}

  <details class="row glass-card" data-testid="me-people">
    <summary>{@render icon(ICONS.people)}{t('me.people')}</summary>
    <p class="muted">{t('me.people.hint')}</p>
    {#if !people.list.length}<p class="muted">{t('me.people.empty')}</p>{/if}
    <ul class="people">
      {#each people.list as p (p.id)}
        <li data-person={p.id}>
          <input
            aria-label={t('me.people.rename')}
            maxlength={PERSON_NAME_MAX}
            value={p.name}
            onchange={(e) => void renamePerson(p, e.currentTarget.value)}
          />
          <span class="muted">{t(`circle.role.${p.role}` as MessageKey)}</span>
          <button type="button" class="chip" data-role="person-delete" aria-label={`${t('me.people.delete')}: ${p.name}`} onclick={() => void removePerson(p.id)}>×</button>
        </li>
      {/each}
    </ul>
    {#if people.list.length}<p class="muted">{t('me.people.deleteHint')}</p>{/if}
    <form class="adder" onsubmit={(e) => { e.preventDefault(); void addNew(); }}>
      <select data-role="new-circle" aria-label={t('composer.kinds')} bind:value={newCircle} onchange={() => (newRole = 'other')}>
        {#each CIRCLES as c (c)}<option value={c}>{t(`composer.kind.${c}` as MessageKey)}</option>{/each}
      </select>
      <input data-role="new-name" aria-label={t('circle.name')} placeholder={t('circle.name')} maxlength={PERSON_NAME_MAX} bind:value={newName} />
      <select data-role="new-role" aria-label={t('circle.role')} bind:value={newRole}>
        {#each rolesOf(newCircle) as r (r)}<option value={r}>{t(`circle.role.${r}` as MessageKey)}</option>{/each}
      </select>
      <button type="submit" class="chip" data-role="new-save" disabled={!newName.trim()}>{t('circle.save')}</button>
    </form>
  </details>

  {#if featureOn('boundaries')}
    <details class="row glass-card" data-testid="me-needs">
      <summary>{@render icon(ICONS.people)}{t('me.needs')}</summary>
      <p class="muted">{t('me.needs.hint')}</p>
      {#each NEED_CIRCLES as c (c)}
        <label class="need" data-circle={c}>
          <span class="label">{t(`me.needs.${c}` as MessageKey)}</span>
          <textarea
            rows={NEED_LINES_MAX}
            maxlength={NEED_LINES_MAX * (NEED_LINE_MAX + 1)}
            placeholder={t('me.needs.placeholder')}
            value={linesOf(c)}
            onchange={(e) => void chooseNeedLines(c, e.currentTarget.value.split('\n'))}
          ></textarea>
        </label>
        {#if linesOf(c)}
          <button type="button" class="chip" data-role="needs-copy" onclick={() => void copyLines(c)}>
            {copied === c ? t('me.needs.copied') : t('me.needs.copy')}
          </button>
        {/if}
      {/each}
    </details>
  {/if}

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
  .need {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-top: 0.5rem;
  }
  textarea {
    padding: 0.6rem 0.9rem;
    font: inherit;
    color: var(--text);
    border-radius: 1rem;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: color-mix(in oklab, var(--ink-0) 70%, transparent);
    resize: vertical;
  }
  summary {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    min-height: 2.75rem;
    font-size: var(--fs-1);
    font-weight: 600;
    cursor: pointer;
    color: var(--text);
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
  .label {
    margin-top: 0.8rem;
    font-weight: 600;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
    margin-top: 0.5rem;
  }
  .chip {
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: rgb(255 255 255 / 0.07);
    cursor: pointer;
  }
  .chip.on {
    color: var(--ink-0);
    background: var(--text);
    border-color: transparent;
  }
  .chip:disabled {
    cursor: default;
    opacity: 0.75;
  }
  .people {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    margin: 0.5rem 0;
    padding: 0;
    list-style: none;
  }
  .people li,
  .adder {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }
  .adder {
    margin-top: 0.5rem;
  }
  input,
  select {
    min-height: 2.75rem;
    min-width: 0;
    padding: 0 0.8rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: rgb(255 255 255 / 0.07);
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
