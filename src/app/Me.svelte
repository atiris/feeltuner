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
  import { changeReminder } from './reminder';
  import { setSound } from './sound';
  import { conceptLabel } from './concept-label';
  import { openFirstRun } from './first-run.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import ColourMixer from './ColourMixer.svelte';
  import HouseholdPeople from './HouseholdPeople.svelte';
  import ConfirmField from './ConfirmField.svelte';
  import PinPad from './PinPad.svelte';
  import Sheet from './Sheet.svelte';
  import { changePin, choosePin, removePin, writerPad, type Pad } from './pin-flows';
  import WriterChoice from './WriterChoice.svelte';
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
    ownerHasPin,
    renameProfile,
    roster,
  } from './profile-state.svelte';
  import { activeId, isGuest } from './session.svelte';
  import { dock } from './dock-state.svelte';
  import { GROUPS, KID_GROUPS, PERSON_NAME_MAX } from '../domain/people';
  import ChoicePanel from './ChoicePanel.svelte';
  import GlassBead from './GlassBead.svelte';
  import { addGroup, addPerson, groupName, joinGroup, leaveGroup, loadPeople, people, removeGroup, removePerson } from './people-list.svelte';
  import { getNeedsStatus } from '../data/share';
  import { routeHref } from './routes';

  /** The families' hues offered for the profile drop; mixed is no colour. */

  /** A child's own session sets neither its mode nor a PIN (only the owner has one); who writes changes behind the owner's PIN. */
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
  const dayOptions = [1, 2, 3, 4, 5, 6, 0].map((d) => ({ id: String(d), label: new Date(2024, 0, 7 + d).toLocaleDateString(currentLang(), { weekday: 'long' }) }));
  /** The group whose people are shown although it is empty (its chip was tapped). */
  let picked = $state<string | null>(null);
  /** Groups that show their people: those with people, and the tapped one. */
  const shown = $derived(groupIds.filter((g) => g === picked || people.list.some((p) => p.groups.includes(g))));
  const ungrouped = $derived(people.list.filter((p) => !p.groups.length));
  /** The group the "add a person" panel is open for. */
  let panelGroup = $state('');
  let panelOpen = $state(false);
  const panelOptions = $derived(people.list.filter((p) => !p.groups.includes(panelGroup)).map((p) => ({ id: p.id, label: p.name })));
  /** The group a new person is being named for, and the name. */
  let namingIn = $state<string | null>(null);
  let newName = $state('');
  let addingGroup = $state(false);
  let newGroupName = $state('');
  /** The own group whose delete awaits a confirmation (it has people). */
  let confirmGroup = $state<string | null>(null);

  async function addNew(): Promise<void> {
    if (namingIn && (await addPerson(newName, namingIn))) {
      newName = '';
      namingIn = null;
    }
  }

  async function addOwnGroup(): Promise<void> {
    const group = await addGroup(newGroupName);
    if (!group) return;
    newGroupName = '';
    addingGroup = false;
    picked = group.id;
  }

  function dropGroup(id: string): void {
    if (people.list.some((p) => p.groups.includes(id))) confirmGroup = id;
    else void removeGroup(id);
  }

  async function confirmDrop(): Promise<void> {
    if (confirmGroup) await removeGroup(confirmGroup);
    confirmGroup = null;
  }

  function joinPicked(id: string): void {
    const person = people.list.find((p) => p.id === id);
    if (person) void joinGroup(person, panelGroup);
  }

  /** My current "what helps me now" needs: the status shared on the People page. */
  let nowNeeds = $state<string[]>([]);
  onMount(() => {
    void getDb()
      .then((db) => getNeedsStatus(db, activeId()))
      .then((s) => (nowNeeds = s?.needs ?? []))
      .catch(() => undefined);
  });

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
  <section class="glass-card" data-testid="me-identity" aria-labelledby="me-identity-title">
    <h3 id="me-identity-title">{t('me.identity')}</h3>
    <div class="identity">
      <GlassBead label={t('profiles.hue')} data-testid="me-hue" onclick={() => (colours = true)}>
        <span class="drop" style:--hue={session.profile.hue} aria-hidden="true"></span>
      </GlassBead>
      <div class="grow">
        <ConfirmField bind:value={draft} label={t('profiles.name')} ready={nameReady} testid="me-name" onconfirm={() => void renameProfile(session.profile.id, draft)} />
        {#if taken}<p class="hint" data-testid="me-name-taken">{t('profiles.add.taken')}</p>{/if}
      </div>
    </div>
    {#if !child}
      <div data-testid="profile-mode">
        <p class="group-label" id="me-mode-title">{t('profiles.mode')}</p>
        <p class="hint">{t('profiles.mode.hint')}</p>
        <div class="chips" role="radiogroup" aria-labelledby="me-mode-title">
          <button type="button" class="chip" role="radio" aria-checked={!dock.kids} onclick={() => void chooseKids(false)}>{t('firstrun.mode.adult')}</button>
          <button type="button" class="chip" role="radio" aria-checked={dock.kids} onclick={() => void chooseKids(true)}>{t('firstrun.mode.kid')}</button>
        </div>
      </div>
    {/if}
  </section>

  {#if !child}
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
  {:else if ownerHasPin()}
    <section class="glass-card" data-testid="me-writer">
      <WriterChoice
        writer={session.profile.writer ?? 'parent'}
        onpick={(w) => {
          if (w !== (session.profile.writer ?? 'parent')) pad = writerPad(session.profile.id, w);
        }}
      />
      <p class="hint">{t('profiles.writer.hint')}</p>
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
      <div class="now" data-testid="me-needs-now">
        <span class="hint">{t('share.status.title')}</span>
        <div class="chips">
          {#each nowNeeds as id (id)}<span class="chip" aria-pressed="true" data-need={id}>{t(`need.${id}` as MessageKey)}</span>{:else}<span class="hint">{t('me.needs.nowNone')}</span>{/each}
        </div>
        <a class="btn" href={routeHref('people')} data-role="needs-now-edit">{t('me.needs.nowEdit')}</a>
      </div>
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
    <div class="chips" role="group" aria-label={t('peoplerec.group')} data-role="group-chips">
      {#each groupIds as g (g)}
        {@const own = people.groups.find((x) => x.id === g)}
        <span class="pair" data-group-chip={g}>
          <button type="button" class="chip" aria-pressed={shown.includes(g)} onclick={() => (picked = picked === g ? null : g)}>{groupName(g)}</button>
          {#if own}
            <GlassBead small data-role="group-delete" label={`${t('me.people.delete')}: ${own.name}`} onclick={() => dropGroup(own.id)}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg></GlassBead>
          {/if}
        </span>
      {/each}
      {#if addingGroup}
        <form class="inline" onsubmit={(e) => { e.preventDefault(); void addOwnGroup(); }}>
          <input data-role="new-group-name" aria-label={t('me.people.newGroup')} placeholder={t('me.people.newGroup')} maxlength={PERSON_NAME_MAX} bind:value={newGroupName} />
          <GlassBead small type="submit" data-role="new-group-save" disabled={!newGroupName.trim()} label={t('peoplerec.save')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg></GlassBead>
        </form>
      {:else}
        <button type="button" class="chip plus" data-role="group-add" aria-label={t('me.people.newGroup')} onclick={() => (addingGroup = true)}>+</button>
      {/if}
    </div>
    {#if confirmGroup}
      <div class="inline" data-role="group-confirm">
        <span class="hint">{t('me.people.groupConfirm').replace('{name}', groupName(confirmGroup) ?? '')}</span>
        <button type="button" class="btn" data-role="group-confirm-yes" onclick={() => void confirmDrop()}>{t('me.people.delete')}</button>
        <button type="button" class="btn" onclick={() => (confirmGroup = null)}>{t('people.cancel')}</button>
      </div>
    {/if}
    {#each shown as g (g)}
      <div class="members" data-group={g}>
        <h4>{groupName(g)}</h4>
        <div class="chips">
          {#each people.list.filter((p) => p.groups.includes(g)) as p (p.id)}
            <button type="button" class="chip" data-person={p.id} data-role="person-leave" aria-label={t('me.people.removeFrom').replace('{name}', p.name).replace('{group}', groupName(g) ?? '')} onclick={() => void leaveGroup(p, g)}>
              {p.name} <span aria-hidden="true">×</span>
            </button>
          {/each}
          {#if namingIn === g}
            <form class="inline" onsubmit={(e) => { e.preventDefault(); void addNew(); }}>
              <input data-role="new-name" aria-label={t('peoplerec.name')} placeholder={t('peoplerec.name')} maxlength={PERSON_NAME_MAX} bind:value={newName} />
              <GlassBead small type="submit" data-role="new-save" disabled={!newName.trim()} label={t('peoplerec.save')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg></GlassBead>
            </form>
          {:else}
            <button type="button" class="chip plus" data-role="member-add" aria-label={t('me.people.addTo').replace('{group}', groupName(g) ?? '')} onclick={() => ((panelGroup = g), (panelOpen = true))}>+</button>
          {/if}
        </div>
      </div>
    {/each}
    {#if ungrouped.length}
      <div class="members" data-role="ungrouped">
        <h4>{t('me.people.ungrouped')}</h4>
        <div class="chips">
          {#each ungrouped as p (p.id)}
            <button type="button" class="chip" data-person={p.id} data-role="person-delete" aria-label={`${t('me.people.delete')}: ${p.name}`} onclick={() => void removePerson(p.id)}>
              {p.name} <span aria-hidden="true">×</span>
            </button>
          {/each}
        </div>
      </div>
    {/if}
    {#if people.list.length}<p class="hint">{t('me.people.deleteHint')}</p>{/if}
    <ChoicePanel
      label={t('me.people.addTo').replace('{group}', groupName(panelGroup) ?? '')}
      options={panelOptions}
      value={[]}
      bind:open={panelOpen}
      searchLabel={t('choice.search')}
      onconfirm={([id]) => joinPicked(id!)}
      secondary={{ label: t('me.people.newPerson'), onclick: () => ((namingIn = panelGroup), (newName = '')) }}
      testid="member-add-panel"
    />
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
  <ColourMixer hue={session.profile.hue} onconfirm={(hue) => void pickHue(hue)} oncancel={() => (colours = false)} />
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
  .pair,
  .inline {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
  }
  .inline input {
    min-width: 0;
    width: 11rem;
  }
  .members {
    margin-top: var(--s-3);
  }
  .members h4 {
    margin: 0;
    font-size: var(--fs-label);
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .now {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: var(--s-1);
    margin-top: var(--s-2);
  }
</style>
