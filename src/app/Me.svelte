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
  import { DEFAULT_COMPASS_DAY, VALUES, VALUES_MAX, cleanValues, toggleValue, valuesMissing } from '../domain/compass';
  import { districtHistory } from '../domain/districts';
  import { FEATURES, NEED_CIRCLES, NEED_LINES_MAX, NEED_LINE_MAX, type Feature, type NeedCircle } from '../domain/profile';
  import { changeReminder } from './reminder';
  import { setSound } from './sound';
  import { conceptLabel } from './concept-label';
  import { openFirstRun } from './first-run.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import Profiles from './Profiles.svelte';
  import { dayAreasOf, offeredDayAreas } from '../domain/day';
  import { categoryOn, listedCategories } from '../domain/questions';
  import { ensureQuestions, questionCategories } from './questions.svelte';
  import { chooseCompassDay, chooseQuestionCategory, chooseDayArea, chooseFeature, chooseNeedLines, chooseValues, featureOn } from './profile-state.svelte';
  import { activeId, isGuest } from './session.svelte';
  import { dock } from './dock-state.svelte';
  import { GROUPS, KID_GROUPS, PERSON_NAME_MAX } from '../domain/people';
  import ChoicePanel from './ChoicePanel.svelte';
  import GlassBead from './GlassBead.svelte';
  import { addGroup, addPerson, groupName, loadPeople, movePerson, people, removeGroup, removePerson, renameGroup, renamePerson } from './people-list.svelte';

  const ICONS = {
    person: 'M12 8m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5 20c0-4 3.2-6 7-6s7 2 7 6',
    people: 'M9 8m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0M3.5 19c0-3.5 2.5-5 5.5-5s5.5 1.5 5.5 5M17 9a2.5 2.5 0 1 0 0-5M17.5 14c2 .3 3.5 1.7 3.5 5',
    tune: 'M4 8h9m4 0h3M4 16h3m4 0h9M16 8m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8 16m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    about: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M12 11v5.5M12 7.8v.2',
    desired: 'M12 12m-8.5 0a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0M12 12m-4.5 0a4.5 4.5 0 1 0 9 0a4.5 4.5 0 1 0-9 0M12 12m-.6 0a.6.6 0 1 0 1.2 0a.6.6 0 1 0-1.2 0',
    values: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
    needs: 'M5 5h14v10H11l-4 4v-4H5z',
  };

  /** The groups of the tree: the built-in ones of the mode, then the profile's own. */
  const groupIds = $derived([...(dock.kids ? KID_GROUPS : GROUPS), ...people.groups.map((g) => g.id)]);
  const groupOptions = $derived(groupIds.map((id) => ({ id, label: groupName(id) ?? id })));
  const dayOptions = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ id: String(d), label: new Date(2024, 0, 7 + d).toLocaleDateString(currentLang(), { weekday: 'long' }) }));
  let newGroupId = $state<string>('family');
  let newName = $state('');
  let newGroupName = $state('');

  async function addNew(): Promise<void> {
    if (await addPerson(newName, newGroupId)) newName = '';
  }

  async function addOwnGroup(): Promise<void> {
    const group = await addGroup(newGroupName);
    if (!group) return;
    newGroupName = '';
    newGroupId = group.id;
  }

  const chosenValues = $derived(cleanValues(session.profile.values));
  const dayAreas = $derived(dayAreasOf(session.profile.dayAreas, featureOn('sex')));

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

  onMount(ensureQuestions);
  const categories = $derived(listedCategories(questionCategories(), dock.kids));

  const districtName = (id: string): string => t(`district.${id}.${dock.kids ? 'kidName' : 'name'}` as MessageKey);

  /** Turning a feature off also silences what runs by itself. */
  async function setFeature(feature: Feature, on: boolean): Promise<void> {
    await chooseFeature(feature, on);
    if (on) return;
    if (feature === 'sound') await setSound({ enabled: false });
    if (feature === 'reminders') await changeReminder(activeId(), null);
  }
</script>

{#snippet icon(path: string)}
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={path} /></svg>
{/snippet}

{#if !isGuest()}
  <details class="row glass-card" data-testid="me-about">
    <summary>{@render icon(ICONS.about)}{t('me.about')}</summary>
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
    {#if categories.length}
      <p class="label">{t('me.questions')}</p>
      <p class="muted">{t('me.questions.hint')}</p>
      {#each categories as c (c.category)}
        <div class="switch" data-question-category={c.category}>
          <span>{c.title}</span>
          <LiquidToggle checked={categoryOn(c, session.profile.questions)} label={c.title} onchange={(on) => void chooseQuestionCategory(c.category, on)} />
        </div>
      {/each}
    {/if}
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
      <summary>{@render icon(ICONS.desired)}{t('desired.title')}</summary>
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
      <summary>{@render icon(ICONS.values)}{t('me.values')}</summary>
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
      {#if valuesMissing(chosenValues)}
        <p class="muted" data-testid="values-missing">{t('me.values.missing').replace('{n}', String(valuesMissing(chosenValues)))}</p>
      {/if}
      <div class="need">
        <ChoicePanel
          label={t('me.compassDay')}
          options={dayOptions}
          value={[String(session.profile.compassDay ?? DEFAULT_COMPASS_DAY)]}
          summary={dayOptions.find((o) => o.id === String(session.profile.compassDay ?? DEFAULT_COMPASS_DAY))?.label ?? ''}
          searchLabel={t('choice.search')}
          onconfirm={([id]) => void chooseCompassDay(Number(id))}
          testid="compass-day"
        />
      </div>
      <p class="muted">{t('me.compassDay.hint')}</p>
    </details>
  {/if}

  <details class="row glass-card" data-testid="me-people">
    <summary>{@render icon(ICONS.people)}{t('me.people')}</summary>
    <p class="muted">{t('me.people.hint')}</p>
    <ul class="tree">
      {#each groupIds as g (g)}
        {@const own = people.groups.find((x) => x.id === g)}
        {@const members = people.list.filter((p) => p.group === g)}
        <li class="group" data-group={g}>
          {#if own}
            <input data-role="group-rename" aria-label={t('me.people.rename')} maxlength={PERSON_NAME_MAX} value={own.name} onchange={(e) => void renameGroup(own, e.currentTarget.value)} />
            <GlassBead small data-role="group-delete" disabled={members.length > 0} label={`${t('me.people.delete')}: ${own.name}`} onclick={() => void removeGroup(own.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg></GlassBead>
          {:else}
            <span class="group-name">{groupName(g)}</span>
          {/if}
          <ul class="people">
            {#each members as p (p.id)}
              <li data-person={p.id}>
                <input aria-label={t('me.people.rename')} maxlength={PERSON_NAME_MAX} value={p.name} onchange={(e) => void renamePerson(p, e.currentTarget.value)} />
                <ChoicePanel
                  label={`${t('me.people.move')}: ${p.name}`}
                  options={groupOptions}
                  value={[p.group]}
                  summary={groupName(p.group) ?? p.group}
                  bare
                  searchLabel={t('choice.search')}
                  onconfirm={([id]) => void movePerson(p, id!)}
                  testid="person-move"
                />
                <GlassBead small data-role="person-delete" label={`${t('me.people.delete')}: ${p.name}`} onclick={() => void removePerson(p.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg></GlassBead>
              </li>
            {/each}
          </ul>
        </li>
      {/each}
    </ul>
    {#if people.list.length}<p class="muted">{t('me.people.deleteHint')}</p>{/if}
    <form class="adder" onsubmit={(e) => { e.preventDefault(); void addNew(); }}>
      <ChoicePanel
        label={t('peoplerec.group')}
        options={groupOptions}
        value={[newGroupId]}
        summary={groupName(newGroupId) ?? newGroupId}
        searchLabel={t('choice.search')}
        onconfirm={([id]) => (newGroupId = id!)}
        testid="new-group"
      />
      <input data-role="new-name" aria-label={t('peoplerec.name')} placeholder={t('peoplerec.name')} maxlength={PERSON_NAME_MAX} bind:value={newName} />
      <button type="submit" class="btn" data-role="new-save" disabled={!newName.trim()}>{t('peoplerec.save')}</button>
    </form>
    <form class="adder" onsubmit={(e) => { e.preventDefault(); void addOwnGroup(); }}>
      <input data-role="new-group-name" aria-label={t('me.people.newGroup')} placeholder={t('me.people.newGroup')} maxlength={PERSON_NAME_MAX} bind:value={newGroupName} />
      <button type="submit" class="btn" data-role="new-group-save" disabled={!newGroupName.trim()}>{t('peoplerec.save')}</button>
    </form>
  </details>

  {#if featureOn('boundaries')}
    <details class="row glass-card" data-testid="me-needs">
      <summary>{@render icon(ICONS.needs)}{t('me.needs')}</summary>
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

  <button type="button" class="btn" onclick={openFirstRun}>{t('settings.welcome')}</button>
{/if}

<style>
  .row {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    margin-top: 0.8rem;
  }
  details.row {
    display: block;
  }
  /* The summary is the whole closed box: equal space above and below. */
  details.row:not([open]) {
    padding-bottom: 0.2rem;
  }
  .need {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-top: 0.5rem;
  }
  textarea {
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
  summary::after {
    content: '';
    width: 0.55rem;
    height: 0.55rem;
    margin-left: auto;
    flex: none;
    border-right: 2px solid currentColor;
    border-bottom: 2px solid currentColor;
    transform: rotate(45deg);
    transition: transform 0.2s;
  }
  details[open] > summary {
    color: var(--c-calm);
  }
  details[open] > summary::after {
    transform: rotate(-135deg);
  }
  @media (prefers-reduced-motion: reduce) {
    summary::after {
      transition: none;
    }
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
    font-size: var(--fs-meta);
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
    font-size: var(--fs-meta);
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
  .people {
    display: flex;
    flex-direction: column;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .people li {
    display: flex;
    align-items: center;
    gap: var(--s-2);
    min-height: 56px;
  }
  .people li + li {
    border-top: 1px solid rgb(255 255 255 / 0.12);
  }
  .people li input {
    flex: 1;
    min-width: 0;
  }
  .group-name {
    flex: 1;
    font-size: var(--fs-label);
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .group > input {
    flex: 1;
    min-width: 0;
  }
  .adder {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }
  .tree {
    margin: 0.5rem 0;
    padding: 0;
    list-style: none;
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    margin-bottom: 0.4rem;
  }
  .group > .people {
    flex-basis: 100%;
    min-width: 0;
    margin: 0;
  }
  .adder {
    margin-top: 0.5rem;
  }
</style>
