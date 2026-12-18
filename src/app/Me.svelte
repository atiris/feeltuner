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
  import { ADULT_FEATURES, DEFAULT_LOCK_MINUTES, FEATURES, LOCK_MINUTES, NEED_CIRCLES, NEED_LINES_MAX, NEED_LINE_MAX, nameTaken, type Feature, type NeedCircle } from '../domain/profile';
  import { FAMILIES, familyHue } from '../gfx/color';
  import { changeReminder } from './reminder';
  import { setSound } from './sound';
  import { conceptLabel } from './concept-label';
  import { openFirstRun } from './first-run.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import HouseholdPeople from './HouseholdPeople.svelte';
  import NamePill from './NamePill.svelte';
  import PinPad from './PinPad.svelte';
  import Sheet from './Sheet.svelte';
  import { changePin, choosePin, removePin, type Pad } from './pin-flows';
  import { settingsHref } from './routes';
  import { dayAreasOf, offeredDayAreas } from '../domain/day';
  import { categoryOn, listedCategories } from '../domain/questions';
  import { ensureQuestions, questionCategories } from './questions.svelte';
  import {
    chooseCompassDay,
    chooseDayArea,
    chooseFeature,
    chooseHue,
    chooseKids,
    chooseLockMinutes,
    chooseNeedLines,
    chooseQuestionCategory,
    chooseValues,
    featureOn,
    renameProfile,
    roster,
  } from './profile-state.svelte';
  import { activeId, isGuest } from './session.svelte';
  import { dock } from './dock-state.svelte';
  import { GROUPS, KID_GROUPS, PERSON_NAME_MAX } from '../domain/people';
  import ChoicePanel from './ChoicePanel.svelte';
  import GlassBead from './GlassBead.svelte';
  import { addGroup, addPerson, groupName, loadPeople, movePerson, people, removeGroup, removePerson, renameGroup, renamePerson } from './people-list.svelte';

  /** The families' hues offered for the profile drop; mixed is no colour. */
  const HUE_FAMILIES = FAMILIES.filter((f) => f !== 'mixed');

  /** A child profile's own session sets neither its mode nor its PIN: a parent does, from their profile. */
  const child = $derived(session.profile.kind === 'child');

  // The name pill confirms only a changed name no other profile has.
  let draft = $state(session.profile.name);
  const taken = $derived(nameTaken(roster.profiles, draft, session.profile.id));
  const nameReady = $derived(!!draft.trim() && draft.trim() !== session.profile.name.trim() && !taken);

  let colours = $state(false);
  let pad = $state<Pad | null>(null);

  /** Kid mode never has the adult features, so their switches are not offered. */
  const features = $derived(dock.kids ? FEATURES.filter((f) => !ADULT_FEATURES.includes(f)) : FEATURES);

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

  /** The menu's "Where I want to get" opens this page at that card (`#/me/desired`). */
  function followHash(): void {
    if (location.hash === '#/me/desired') requestAnimationFrame(() => document.getElementById('me-desired')?.scrollIntoView({ block: 'start' }));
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

  async function pickHue(hue: number): Promise<void> {
    colours = false;
    await chooseHue(hue);
  }
</script>

{#if isGuest()}
  <section class="glass-card" data-testid="guest-exit">
    <h3>{t('guest.title')}</h3>
    <p class="hint">{t('guest.ends')}</p>
  </section>
{:else}
  <!-- Who I am: the colour of my drop and my name, one row. -->
  <section class="glass-card identity" data-testid="me-identity" aria-label={t('profiles.name')}>
    <GlassBead label={t('profiles.hue')} data-testid="me-hue" onclick={() => (colours = true)}>
      <span class="drop" style:--hue={session.profile.hue} aria-hidden="true"></span>
    </GlassBead>
    <div class="grow">
      <NamePill bind:value={draft} label={t('profiles.name')} ready={nameReady} testid="me-name" onconfirm={() => void renameProfile(session.profile.id, draft)} />
      {#if taken}<p class="hint" data-testid="me-name-taken">{t('profiles.add.taken')}</p>{/if}
    </div>
  </section>

  {#if !child}
    <section class="glass-card" data-testid="profile-mode" aria-labelledby="me-mode-title">
      <h3 id="me-mode-title">{t('profiles.mode')}</h3>
      <div class="chips" role="radiogroup" aria-labelledby="me-mode-title">
        <button type="button" class="chip" role="radio" aria-checked={!dock.kids} onclick={() => void chooseKids(false)}>{t('firstrun.mode.adult')}</button>
        <button type="button" class="chip" role="radio" aria-checked={dock.kids} onclick={() => void chooseKids(true)}>{t('firstrun.mode.kid')}</button>
      </div>
      <p class="hint">{t('profiles.mode.hint')}</p>
    </section>

    <section class="glass-card" data-testid="me-pin" aria-labelledby="me-pin-title">
      <h3 id="me-pin-title">{t('me.pin')}</h3>
      <p class="hint">{session.profile.pin ? t('profiles.pinOn') : t('me.pin.none')}</p>
      <div class="chips">
        {#if session.profile.pin}
          <button type="button" class="btn" onclick={() => (pad = changePin(session.profile, (next) => (pad = next)))}>{t('profiles.pinChange')}</button>
          <button type="button" class="btn" onclick={() => (pad = removePin(session.profile))}>{t('profiles.pinClear')}</button>
        {:else}
          <button type="button" class="btn" onclick={() => (pad = choosePin(session.profile))}>{t('profiles.pinSet')}</button>
        {/if}
      </div>
      {#if session.profile.pin}
        {@const delay = session.profile.lockMinutes ?? DEFAULT_LOCK_MINUTES}
        <p class="group-label" id="me-lock-title">{t('profiles.lockAfter')}</p>
        <div class="chips" role="radiogroup" aria-labelledby="me-lock-title" data-testid="lock-minutes">
          {#each LOCK_MINUTES as m (m)}
            <button type="button" class="chip" role="radio" aria-checked={m === delay} onclick={() => void chooseLockMinutes(m)}
              >{t('profiles.lockMinutes').replace('{n}', String(m))}</button
            >
          {/each}
        </div>
      {/if}
    </section>
  {/if}

  {#if featureOn('desired')}
    <section class="glass-card" id="me-desired" data-testid="me-desired" aria-labelledby="me-desired-title">
      <h3 id="me-desired-title">{t('desired.title')}</h3>
      <p class="hint">{t('desired.hint')}</p>
      <div class="chips">
        {#each [undefined, ...DESIRED_STATES] as id (id ?? 'none')}
          {@const on = session.profile.desired === id}
          <button type="button" class="chip" class:on aria-pressed={on} data-desired={id ?? 'none'} onclick={() => void chooseDesired(id)}
            >{id ? t(`desired.state.${id}`) : t('desired.none')}</button
          >
        {/each}
      </div>
    </section>
  {/if}

  {#if featureOn('compass')}
    <section class="glass-card" data-testid="me-values" aria-labelledby="me-values-title">
      <h3 id="me-values-title">{t('me.values')}</h3>
      <p class="hint">{t('me.values.hint')}</p>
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
        <p class="hint" data-testid="values-missing">{t('me.values.missing').replace('{n}', String(valuesMissing(chosenValues)))}</p>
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
      <p class="hint">{t('me.compassDay.hint')}</p>
    </section>
  {/if}

  {#if featureOn('boundaries')}
    <section class="glass-card" data-testid="me-needs" aria-labelledby="me-needs-title">
      <h3 id="me-needs-title">{t('me.needs')}</h3>
      <p class="hint">{t('me.needs.hint')}</p>
      {#each NEED_CIRCLES as c (c)}
        <label class="need" data-circle={c}>
          <span class="hint">{t(`me.needs.${c}` as MessageKey)}</span>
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
    </section>
  {/if}

  <section class="glass-card" data-testid="me-people" aria-labelledby="me-people-title">
    <h3 id="me-people-title">{t('me.people')}</h3>
    <p class="hint">{t('me.people.hint')}</p>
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
    {#if people.list.length}<p class="hint">{t('me.people.deleteHint')}</p>{/if}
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
  </section>

  <details class="fold glass-card" data-testid="me-tuning">
    <summary>{t('me.tuning')}</summary>
    <p class="hint">{t('me.tuning.hint')}</p>
    {#each features as feature (feature)}
      <div class="srow">
        <span class="name">{t(`me.feature.${feature}` as MessageKey)}</span>
        <LiquidToggle
          checked={featureOn(feature)}
          label={t(`me.feature.${feature}` as MessageKey)}
          onchange={(on) => void setFeature(feature, on)}
        />
      </div>
      {#if feature === 'sex' && featureOn(feature) && !session.profile.pin}
        <p class="hint" data-testid="sex-plain">{t('me.feature.sex.plain')}</p>
      {/if}
    {/each}
    <p class="group-label">{t('me.dayAreas')}</p>
    <p class="hint">{t('me.dayAreas.hint')}</p>
    <div class="chips" data-testid="me-day-areas">
      {#each offeredDayAreas(featureOn('sex')) as area (area)}
        {@const on = dayAreas.includes(area)}
        {#if area === 'overall'}
          <span class="hint" data-area={area}>{t(`day.area.${area}` as MessageKey)}</span>
        {:else}
          <button type="button" class="chip" class:on aria-pressed={on} data-area={area} onclick={() => void chooseDayArea(area, !on)}
            >{t(`day.area.${area}` as MessageKey)}</button
          >
        {/if}
      {/each}
    </div>
  </details>

  {#if categories.length}
    <details class="fold glass-card" data-testid="me-questions">
      <summary>{t('me.questions')}</summary>
      <p class="hint">{t('me.questions.hint')}</p>
      {#each categories as c (c.category)}
        <div class="srow" data-question-category={c.category}>
          <span class="name">{c.title}</span>
          <LiquidToggle checked={categoryOn(c, session.profile.questions)} label={c.title} onchange={(on) => void chooseQuestionCategory(c.category, on)} />
        </div>
      {/each}
    </details>
  {/if}

  <section class="glass-card" data-testid="me-about" aria-labelledby="me-data-title">
    <h3 id="me-data-title">{t('me.data')}</h3>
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
    <div class="chips">
      {#if !dock.kids}<a class="btn" href={settingsHref('data')}>{t('settings.fold.data')}</a>{/if}
      <button type="button" class="btn" onclick={openFirstRun}>{t('settings.welcome')}</button>
    </div>
  </section>

  {#if !dock.kids}<HouseholdPeople />{/if}
{/if}

{#if colours}
  <Sheet label={t('profiles.hue')} title={t('profiles.hue')} onclose={() => (colours = false)}>
    <div class="swatches" role="group" aria-label={t('profiles.hue')} data-testid="profile-hues">
      {#each HUE_FAMILIES as f (f)}
        <button
          type="button"
          class="drop pick"
          style:--hue={`var(--hue-${f})`}
          aria-label={t(`family.${f}.name` as MessageKey)}
          aria-pressed={Math.round(session.profile.hue) === Math.round(familyHue(f))}
          onclick={() => void pickHue(familyHue(f))}
        ></button>
      {/each}
    </div>
  </Sheet>
{/if}
{#if pad}
  {#key pad}
    <PinPad title={pad.title} lockOf={pad.lockOf} confirm={pad.confirm ?? false} submit={pad.submit} onclose={() => (pad = null)} />
  {/key}
{/if}

<style>
  section,
  details {
    margin-top: var(--s-4);
  }
  section:first-child {
    margin-top: 0;
  }
  section > .hint,
  details > .hint {
    margin-top: var(--s-1);
  }
  /* The identity card has no title row: the colour bead and the name pill are its first line. */
  .identity {
    display: flex;
    align-items: flex-end;
    gap: var(--s-3);
    padding-top: var(--s-4);
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  .grow .hint {
    margin-top: var(--s-1);
  }
  .drop {
    display: block;
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 40%), hsl(var(--hue) 70% 62%);
  }
  .swatches {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-3);
    padding: var(--s-2) 0 var(--s-4);
  }
  /* A feeling drop at 40 px with a 48 px hit area; the picked one wears the white ring. */
  .drop.pick {
    position: relative;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    cursor: pointer;
  }
  .drop.pick::after {
    content: '';
    position: absolute;
    inset: -4px;
  }
  .drop.pick[aria-pressed='true'] {
    box-shadow: 0 0 0 2px var(--bg), 0 0 0 4px var(--text);
  }
  .need {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    margin-top: var(--s-2);
  }
  dl {
    display: grid;
    grid-template-columns: auto 1fr;
    gap: var(--s-1) var(--s-4);
    margin: var(--s-2) 0 var(--s-3);
    font-size: var(--fs-meta);
  }
  dt {
    color: var(--text-dim);
  }
  dd,
  p {
    margin: 0;
  }
  .chips {
    align-items: center;
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
    margin-top: var(--s-3);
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
    border-top: 1px solid var(--hairline);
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
  .tree {
    margin: var(--s-2) 0;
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
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    margin-top: var(--s-2);
  }
  .adder input {
    flex: 1 1 100%;
  }
</style>
