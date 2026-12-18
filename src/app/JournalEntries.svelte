<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEvents, listRecords, saveEvent, setEntryDeleted, setEventDeleted, updateEntry } from '../data/entries';
  import { AREAS, type AreaId } from '../domain/area';
  import { cutText, diaryTitle, moodOf, type DiaryEntry, type Entry, type KeyEvent } from '../domain/entry';
  import BodyMarker, { figureMarks } from './BodyMarker.svelte';
  import { filterDiary, filterEntries, filterPrivate, groupByDay, type JournalFilter, type PrivateRecord } from '../domain/journal';
  import { listDiary } from '../data/private-store';
  import { listIntimate } from '../data/intimate';
  import { listPartner } from '../data/partner';
  import { listPeers, type Peer } from '../data/peers';
  import { isKidMode } from '../domain/profile';
  import { lock } from './lock-state.svelte';
  import { relayConfig } from './relay-state.svelte';
  import { reachable } from './share-out';
  import DiaryRecord from './kinds/DiaryRecord.svelte';
  import { featureOn } from './profile-state.svelte';
  import { activeId, isGuest, session } from './session.svelte';
  import { FAMILY_IDS, model, type FamilyId } from '../domain/model';
  import { dock } from './dock-state.svelte';
  import { dotSize } from './drop-style';
  import DropDot from './DropDot.svelte';
  import ChoicePanel from './ChoicePanel.svelte';
  import EntrySheet from './EntrySheet.svelte';
  import GlassBead from './GlassBead.svelte';
  import SearchPill from './SearchPill.svelte';
  import { DIARY_ICON, EVENT_ICON, KIND_ICON } from './record-kinds';
  import type { ChoiceOption } from './choice-order';
  import PrivateActions from './PrivateActions.svelte';
  import EventSheet from './EventSheet.svelte';
  import WhatNow from './WhatNow.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import { conceptLabel } from './concept-label';
  import { composer, openComposer, openDayRecord } from './composer-state.svelte';
  import { shareOut } from './share-out';
  import { ATMOSPHERE } from '../domain/people';
  import { groupName, loadPeople, personName } from './people-list.svelte';
  import { pourIntoDrop } from './stage.svelte';
  import { showToast } from './toast-state.svelte';

  const DAY_MS = 86_400_000;
  const RANGES = ['all', '7', '30', '90'] as const;
  type RangeId = (typeof RANGES)[number];

  const msg = (key: string): string => t(key as MessageKey);

  /** Days rendered at first and added each time the reader nears the end. */
  const PAGE_DAYS = 30;

  /** Raw: the lists are only replaced, and a deep proxy makes every pass over a long history slow. */
  let entries = $state.raw<Entry[]>([]);
  let events = $state.raw<KeyEvent[]>([]);
  let shown = $state(PAGE_DAYS);
  let loaded = $state(false);
  let failed = $state(false);
  let showFilters = $state(false);
  let family = $state<FamilyId | ''>('');
  let conceptId = $state('');
  let tag = $state('');
  let area = $state<AreaId | ''>('');
  let range = $state<RangeId>('all');
  let openEntry = $state<Entry | null>(null);
  let whatNowEntry = $state<Entry | null>(null);
  let openEvent = $state<{ event: KeyEvent; isNew: boolean } | null>(null);
  /** Diary pages, decrypted in memory only while the profile is open; gone with the view on a lock. */
  let pages = $state.raw<DiaryEntry[]>([]);
  let openPage = $state<DiaryEntry | null>(null);
  /** Private partner and intimate records, decrypted in memory only while the profile is open, like the diary pages. */
  let records = $state.raw<PrivateRecord[]>([]);
  /** Paired people the relay reaches: a private record goes to the one chosen, never to all. */
  let peers = $state.raw<Peer[]>([]);
  let query = $state('');

  /** The personal diary is for grown-ups in their own profile. */
  const diaryOn = $derived(featureOn('diary') && !dock.kids && !isGuest());
  /** Partner and intimate records belong to a grown-up's own profile, never a kid's or a guest's. */
  const privateOn = $derived(!isGuest() && !isKidMode(session.profile));
  const from = $derived(range === 'all' ? undefined : Date.now() - Number(range) * DAY_MS);
  const active = $derived(!!family || !!conceptId || !!tag || !!area || range !== 'all');
  const filter = $derived<JournalFilter>({
    ...(family ? { family } : {}),
    ...(conceptId ? { conceptId } : {}),
    ...(tag ? { tag } : {}),
    ...(area ? { area } : {}),
    ...(from !== undefined ? { from } : {}),
    ...(query.trim() ? { text: query.trim() } : {}),
  });
  const visibleEntries = $derived(filterEntries(entries, filter));
  const visiblePages = $derived(filterDiary(pages, filter));
  const visibleRecords = $derived(filterPrivate(records, filter));
  const visibleEvents = $derived(from === undefined ? events : events.filter((e) => e.time >= from));
  const days = $derived(groupByDay(visibleEntries, visibleEvents, visibleRecords, visiblePages));
  const anything = $derived(entries.length + events.length + pages.length + records.length > 0);
  const pageDays = $derived(days.slice(0, shown));
  // A new filter starts again from the newest page.
  $effect(() => {
    void filter;
    shown = PAGE_DAYS;
  });
  const showOlder = (): void => {
    shown += PAGE_DAYS;
  };
  /** Pages in the next days as the "older" button comes within a screen of the view. */
  const nearEnd = (el: HTMLElement) => {
    void shown;
    const io = new IntersectionObserver((seen) => seen.some((s) => s.isIntersecting) && showOlder(), { rootMargin: '100% 0px' });
    io.observe(el);
    return () => io.disconnect();
  };
  const tags = $derived([...new Set(entries.map((e) => e.tag).filter(Boolean))].sort());
  const conceptIds = $derived(
    [...new Set(entries.flatMap((e) => e.feelings.map((f) => f.conceptId)))].sort((a, b) =>
      conceptLabel(a).localeCompare(conceptLabel(b), currentLang()),
    ),
  );
  const pinnedIds = $derived(new Set(events.map((e) => e.entryId)));
  const pinnedEvent = $derived(openEntry ? events.find((e) => e.entryId === openEntry!.id) : undefined);

  /** Bumped by each load and each lock: a load that finishes after a newer one or a lock is dropped. */
  let epoch = 0;

  async function load(): Promise<void> {
    const mine = ++epoch;
    try {
      const db = await getDb();
      const id = activeId();
      // Locked, the sealed lists stay sealed: they throw until the PIN opens the profile.
      const [e, ev, p, partner, intimate, reach] = await Promise.all([
        listRecords(db, id),
        listEvents(db, id),
        diaryOn ? listDiary(db, id).catch(() => []) : Promise.resolve([]),
        privateOn ? listPartner(db, id).catch(() => []) : Promise.resolve([]),
        privateOn && featureOn('sex') ? listIntimate(db, id).catch(() => []) : Promise.resolve([]),
        privateOn && relayConfig.enabled ? listPeers(db, id).then((all) => all.filter(reachable)) : Promise.resolve([]),
      ]);
      if (mine !== epoch) return;
      [entries, events] = [e, ev];
      if (!lock.locked) {
        pages = p;
        records = [
          ...partner.map((r): PrivateRecord => ({ record: 'partner', ...r })),
          ...intimate.map((r): PrivateRecord => ({ record: 'intimate', ...r })),
        ];
        peers = reach;
      }
      failed = false;
    } catch {
      failed = true;
    }
    loaded = true;
  }

  onMount(() => {
    void load();
    void loadPeople();
  });
  // An entry composed while the journal is showing joins the list when the composer closes.
  let wasOpen = false;
  $effect(() => {
    const open = composer.open;
    if (wasOpen && !open) void load();
    wasOpen = open;
  });
  // Locked: nothing sealed stays in memory here; the PIN brings it back.
  let wasLocked = false;
  $effect(() => {
    const locked = lock.locked;
    if (locked) {
      epoch++;
      pages = [];
      records = [];
      openPage = null;
    } else if (wasLocked) void load();
    wasLocked = locked;
  });

  const dayLabel = (start: number): string =>
    new Date(start).toLocaleDateString(currentLang(), {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      ...(new Date(start).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
    });
  const timeLabel = (time: number): string =>
    new Date(time).toLocaleTimeString(currentLang(), { hour: '2-digit', minute: '2-digit' });

  const bodyLabel = (e: Entry): string =>
    t('journal.body').replace(
      '{list}',
      e.body
        .map(
          (m) =>
            `${msg(`bodymap.region.${m.region}`)} ${[...m.sensations.map((s) => msg(`bodymap.sensation.${s}`)), ...m.conceptIds.map((c) => msg(`concept.${c}.label`))].join(', ')}`.trim(),
        )
        .join(', '),
    );
  /** The life areas said for an entry, the free text standing in for "other". */
  const areaNames = (e: Entry): string =>
    (e.areas ?? []).map((a) => (a === 'other' && e.areaOther ? e.areaOther : msg(`area.${a}`))).join(', ');
  /** A people record: the group and person it is about, the scales given, the needs and the feelings. */
  function peopleParts(e: Entry): string[] {
    return [
      groupName(e.groupId) ?? t('peoplerec.groupGone'),
      ...(e.personId ? [personName(e.personId) ?? t('peoplerec.personGone')] : []),
      ...ATMOSPHERE.flatMap((id) => (e.atmosphere?.[id] ? [`${msg(`atmosphere.${id}`)} ${e.atmosphere[id]}`] : [])),
      ...(e.needs ?? []).map((n) => msg(`need.${n}`)),
      ...e.feelings.map((f) => conceptLabel(f.conceptId)),
    ];
  }
  /** The one line a non-feeling record shows: a day its digits, a body its energy, sleep and pain, a people record its group and person. */
  function recordSummary(e: Entry): string {
    const fill = (key: string, from: string, to: string | number): string => msg(key).replace(from, String(to));
    const parts =
      e.kind === 'day'
        ? (e.ratings ?? []).map((r) => `${msg(`day.area.${r.area}`)} ${r.value}`)
        : e.kind === 'people'
          ? peopleParts(e)
          : [
            ...(e.energy !== undefined ? [fill('journal.record.energy', '{n}', e.energy)] : []),
            ...(e.sleepHours !== undefined ? [fill('journal.record.sleep', '{h}', e.sleepHours.toLocaleString(currentLang()))] : []),
            ...(e.sleepQuality !== undefined ? [fill('journal.record.sleepQuality', '{n}', e.sleepQuality)] : []),
            ...(e.body.some((m) => m.pain)
              ? [fill('journal.record.pain', '{list}', e.body.filter((m) => m.pain).map((m) => `${msg(`bodymap.region.${m.region}`)} ${m.pain}`).join(', '))]
              : []),
          ];
    return parts.join(' · ') || t('journal.record.empty');
  }
  /** A private record's line: a partner record its needs and air, an intimate one its ratings. */
  function privateSummary(r: PrivateRecord): string {
    const parts =
      r.record === 'partner'
        ? [
            r.miss.length ? `${t('people.recordMiss')}: ${r.miss.map((n) => msg(`relneed.${n}`)).join(', ')}` : '',
            r.give.length ? `${t('people.recordGive')}: ${r.give.map((n) => msg(`relneed.${n}`)).join(', ')}` : '',
            r.atmosphere ? `${t('partner.atmosphere')} ${r.atmosphere}/5` : '',
            ...r.feelings.map((f) => conceptLabel(f.conceptId)),
          ]
        : [
            r.desire ? `${t('intimate.desire')} ${r.desire}/5` : '',
            r.activity ? msg(`intimate.activity.${r.activity}`) : '',
            r.satisfaction ? `${t('intimate.satisfaction')} ${r.satisfaction}/5` : '',
          ];
    return parts.filter(Boolean).join(' · ') || t('journal.record.empty');
  }
  const preview = (note: string): string => (note.length > 90 ? `${cutText(note, 90)}…` : note);

  /** The "any" row first, then the options; the filter's value is the id, empty for any. */
  const withAny = (rest: ChoiceOption[]): ChoiceOption[] => [{ id: '', label: t('journal.filter.any'), pinned: true }, ...rest];
  const familyOptions = $derived(withAny(FAMILY_IDS.map((id) => ({ id, label: msg(`family.${id}.name`) }))));
  const conceptOptions = $derived(withAny(conceptIds.map((id) => ({ id, label: conceptLabel(id) }))));
  const tagOptions = $derived(withAny(tags.map((id) => ({ id, label: id }))));
  const areaOptions = $derived(withAny(AREAS.map((id) => ({ id, label: msg(`area.${id}`) }))));
  const labelOf = (options: ChoiceOption[], id: string): string => options.find((o) => o.id === id)?.label ?? '';

  function clearFilters(): void {
    family = '';
    conceptId = '';
    tag = '';
    area = '';
    range = 'all';
  }

  async function pageClosed(): Promise<void> {
    openPage = null;
    await load();
  }

  async function saveEdited(next: Entry, from: DOMRect | undefined): Promise<void> {
    const shared = next.shareLevel !== 'private' || openEntry?.shareLevel !== 'private';
    dock.mood = await updateEntry(await getDb(), next);
    if (shared) void shareOut({ talk: next.talk === true && openEntry?.talk !== true });
    const lead = next.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a));
    pourIntoDrop(from, lead.conceptId);
    openEntry = null;
    await load();
  }

  async function removeEntry(entry: Entry): Promise<void> {
    const db = await getDb();
    dock.mood = await setEntryDeleted(db, entry.id, true);
    openEntry = null;
    await load();
    showToast({
      message: t('toast.entryDeleted'),
      undo: {
        label: t('toast.undo'),
        run: async () => {
          dock.mood = await setEntryDeleted(db, entry.id, false);
          await load();
        },
      },
    });
  }

  function pin(entry: Entry): void {
    const existing = events.find((e) => e.entryId === entry.id);
    openEntry = null;
    openEvent = existing
      ? { event: existing, isNew: false }
      : {
          event: {
            id: crypto.randomUUID(),
            profileId: activeId(),
            time: entry.time,
            title: entry.tag,
            note: '',
            entryId: entry.id,
          },
          isNew: true,
        };
  }

  function addEvent(): void {
    openEvent = {
      event: { id: crypto.randomUUID(), profileId: activeId(), time: Date.now(), title: '', note: '' },
      isNew: true,
    };
  }

  async function storeEvent(next: KeyEvent): Promise<void> {
    await saveEvent(await getDb(), next);
    openEvent = null;
    await load();
  }

  async function removeEvent(event: KeyEvent): Promise<void> {
    const db = await getDb();
    await setEventDeleted(db, event.id, true);
    openEvent = null;
    await load();
    showToast({
      message: t('toast.eventDeleted'),
      undo: {
        label: t('toast.undo'),
        run: async () => {
          await setEventDeleted(db, event.id, false);
          await load();
        },
      },
    });
  }
</script>

{#snippet glyph(path: string)}
  <span class="glyph" aria-hidden="true"><svg viewBox="0 0 24 24"><path d={path} /></svg></span>
{/snippet}

{#snippet recordText(e: Entry)}
  <span class="well">{@render glyph(KIND_ICON[e.kind])}</span>
  <span class="text">
    {#if e.kind === 'body'}
      <span class="title">{msg(`composer.kind.${e.kind}`)}</span>
      <span class="meta" data-role="record-summary">{timeLabel(e.time)} · {recordSummary(e)}</span>
    {:else}
      <span class="title" data-role="record-summary">{recordSummary(e)}</span>
      {#if e.kind !== 'day'}<span class="meta">{timeLabel(e.time)}</span>{/if}
    {/if}
    {#if e.note}<span class="preview" data-role="record-note">{preview(e.note)}</span>{/if}
  </span>
  {#if e.body.length}
    <span class="body" role="img" aria-label={bodyLabel(e)}>
      <BodyMarker readonly marks={figureMarks(e.body)} />
    </span>
  {/if}
{/snippet}

<div class="journal">
  {#if anything}
    <div class="bar">
      <SearchPill data-testid="journal-search" label={t('journal.search')} bind:value={query} />
      {#if entries.length}
        <button type="button" class="chip" aria-expanded={showFilters} onclick={() => (showFilters = !showFilters)}>
          {t('journal.filters')}{active ? ' •' : ''}
        </button>
        <button type="button" class="btn" onclick={addEvent}>{t('journal.addEvent')}</button>
      {/if}
    </div>
  {/if}

  {#if entries.length && showFilters}
    <div class="filters glass-card">
      <ChoicePanel label={t('journal.filter.family')} searchLabel={t('journal.filter.family')} options={familyOptions} value={[family]} summary={labelOf(familyOptions, family)} onconfirm={([id]) => (family = (id ?? '') as FamilyId | '')} />
      <ChoicePanel label={t('journal.filter.concept')} searchLabel={t('journal.filter.concept')} options={conceptOptions} value={[conceptId]} summary={labelOf(conceptOptions, conceptId)} onconfirm={([id]) => (conceptId = id ?? '')} />
      <ChoicePanel label={t('journal.filter.tag')} searchLabel={t('journal.filter.tag')} options={tagOptions} value={[tag]} summary={labelOf(tagOptions, tag)} onconfirm={([id]) => (tag = id ?? '')} />
      <ChoicePanel label={t('journal.filter.area')} searchLabel={t('journal.filter.area')} options={areaOptions} value={[area]} summary={labelOf(areaOptions, area)} onconfirm={([id]) => (area = (id ?? '') as AreaId | '')} testid="filter-area" />
      <div class="period" role="radiogroup" aria-labelledby="journal-period">
        <span id="journal-period" class="label">{t('journal.filter.range')}</span>
        <div class="chips">
          {#each RANGES as r (r)}
            <button type="button" class="chip" role="radio" aria-checked={range === r} onclick={() => (range = r)}>{msg(`journal.range.${r}`)}</button>
          {/each}
        </div>
      </div>
      {#if active}
        <button type="button" class="btn" onclick={clearFilters}>{t('journal.clearFilters')}</button>
      {/if}
    </div>
  {/if}

  {#if failed}
    <p class="note" role="alert">{t('journal.error')}</p>
  {:else if loaded && anything && !days.length}
    <p class="note">{t('journal.noMatch')}</p>
  {:else if loaded && !anything}
    <div class="empty" data-testid="journal-empty">
      <p class="note">{t('journal.empty')}</p>
      <button type="button" class="btn primary" onclick={openComposer}>{t('journal.logFirst')}</button>
    </div>
  {/if}

  <ol class="timeline">
    {#each pageDays as day (day.key)}
      <li class="day">
        <h3>{dayLabel(day.start)}</h3>
        <ul class="list glass-card">
          {#each day.items as item (item.kind === 'entry' ? item.entry.id : item.kind === 'event' ? item.event.id : item.kind === 'private' ? item.record.id : item.page.id)}
            <li>
              {#if item.kind === 'entry' && item.entry.kind !== 'mind'}
                {@const e = item.entry}
                <div class="row record" data-entry={e.id} data-kind={e.kind}>
                  {#if e.kind === 'day' && e.day}
                    <button type="button" class="open" onclick={() => openDayRecord(e.day!)}>{@render recordText(e)}</button>
                  {:else}
                    <span class="open">{@render recordText(e)}</span>
                  {/if}
                  <span class="remove">
                    <GlassBead label={t('journal.record.remove')} onclick={() => removeEntry(e)}>
                      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
                    </GlassBead>
                  </span>
                </div>
              {:else if item.kind === 'entry'}
                {@const e = item.entry}
                <button type="button" class="row" data-entry={e.id} onclick={() => (openEntry = e)}>
                  <span class="well">
                    <DropDot
                      concepts={e.feelings.slice(0, 2).map((f) => f.conceptId)}
                      size={dotSize(Math.max(...e.feelings.map((f) => f.intensity)), 26, 50)}
                    />
                  </span>
                  <span class="text">
                    <span class="title">{#each e.feelings as f, i (i)}{#if i}{' · '}{/if}<span data-concept={f.conceptId}>{conceptLabel(f.conceptId)}</span>{/each}</span>
                    <span class="meta">{timeLabel(e.time)}{e.areas?.length ? ` · ${areaNames(e)}` : ''}{e.tag ? ` · ${e.tag}` : ''}{pinnedIds.has(e.id) ? ' · ' + t('entry.pinnedShort') : ''}</span>
                    {#if e.note}<span class="preview">{preview(e.note)}</span>{/if}
                  </span>
                  {#if e.body.length}
                    <span class="body" role="img" aria-label={bodyLabel(e)} data-testid="journal-body">
                      <BodyMarker readonly marks={figureMarks(e.body, moodOf(e.feelings)?.hue ?? null)} />
                    </span>
                  {/if}
                </button>
              {:else if item.kind === 'private'}
                {@const r = item.record}
                <div class="row record" data-record={r.record} data-id={r.id}>
                  <span class="open">
                    <span class="well">{@render glyph(KIND_ICON[r.record])}</span>
                    <span class="text">
                      <span class="title" data-role="record-summary">{privateSummary(r)}</span>
                      <span class="meta">{timeLabel(r.time)} · {msg(`composer.kind.${r.record}`)}</span>
                      {#if r.note}<span class="preview" data-role="record-note">{preview(r.note)}</span>{/if}
                    </span>
                  </span>
                  <PrivateActions record={r} {peers} onremoved={() => void load()} />
                </div>
              {:else if item.kind === 'page'}
                {@const p = item.page}
                <button type="button" class="row page" data-page={p.id} onclick={() => (openPage = p)}>
                  <span class="well">{@render glyph(DIARY_ICON)}</span>
                  <span class="text">
                    <span class="title">{preview(diaryTitle(p.text))}</span>
                    <span class="meta">{timeLabel(p.time)} · {t('composer.kind.diary')}</span>
                  </span>
                  {#if session.profile.pin}
                    <svg class="lock" viewBox="0 0 24 24" role="img" aria-label={t('diary.sealed')}><path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z" /></svg>
                  {/if}
                </button>
              {:else}
                {@const ev = item.event}
                <button
                  type="button"
                  class="row"
                  data-event={ev.id}
                  onclick={() => (openEvent = { event: ev, isNew: false })}
                >
                  <span class="well">{@render glyph(EVENT_ICON)}</span>
                  <span class="text">
                    <span class="title">{ev.title}</span>
                    <span class="meta">{timeLabel(ev.time)} · {t('journal.event')}</span>
                    {#if ev.note}<span class="preview">{preview(ev.note)}</span>{/if}
                  </span>
                </button>
              {/if}
            </li>
          {/each}
        </ul>
      </li>
    {/each}
  </ol>
  {#if shown < days.length}
    <button type="button" class="btn older" {@attach nearEnd} onclick={showOlder}>{t('journal.older')}</button>
  {/if}
</div>

{#if openEntry}
  <EntrySheet
    entry={openEntry}
    pinned={!!pinnedEvent}
    onsave={saveEdited}
    ondelete={() => removeEntry(openEntry!)}
    onpin={() => pin(openEntry!)}
    onwhatnow={() => {
      whatNowEntry = openEntry;
      openEntry = null;
    }}
    onclose={() => (openEntry = null)}
  />
{/if}
{#if whatNowEntry}
  <WhatNow
    concepts={whatNowEntry.feelings.map((f) => f.conceptId)}
    entry={whatNowEntry}
    onchange={(next) => (entries = entries.map((e) => (e.id === next.id ? next : e)))}
    onclose={() => (whatNowEntry = null)}
  />
{/if}
{#if openPage}
  {#key openPage.id}
    <DiaryRecord page={openPage} onclose={() => void pageClosed()} />
  {/key}
{/if}
{#if openEvent}
  <EventSheet
    event={openEvent.event}
    isNew={openEvent.isNew}
    onsave={storeEvent}
    ondelete={() => removeEvent(openEvent!.event)}
    onclose={() => (openEvent = null)}
  />
{/if}

<style>
  .journal {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
    margin-top: 0.6rem;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  /* The field takes the row's room and wraps above the chips when the row is narrow. */
  .bar > :global(.pill) {
    flex: 1 1 12rem;
  }
  .filters {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    padding-top: 1rem;
  }
  .label {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .period {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .day h3 {
    margin: 0.8rem 0 0.4rem;
    font-size: var(--fs-meta);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .page .lock {
    flex: none;
    width: 1.1rem;
    height: 1.1rem;
    stroke: var(--text-dim);
  }
  .older {
    align-self: center;
    margin: 0.4rem 0 0.8rem;
  }
  .note {
    margin: 0;
    color: var(--text-dim);
  }
  .empty {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.9rem;
  }
  .timeline,
  .list {
    list-style: none;
    margin: 0;
  }
  .timeline {
    padding: 0;
  }
  /* One card per day (design-rules, Record list): rows with hairlines between them. */
  .list {
    padding: 0;
    overflow: hidden;
  }
  .list > li + li {
    border-top: 1px solid var(--hairline);
  }
  .row {
    width: 100%;
    min-height: 56px;
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.4rem 1rem;
    font: inherit;
    text-align: left;
    color: var(--text);
    border: 0;
    background: none;
    cursor: pointer;
  }
  @media (hover: hover) and (pointer: fine) {
    .row:hover {
      background: var(--glass-fill-hover);
    }
  }
  .record {
    gap: 0.3rem;
    padding-right: 0.5rem;
  }
  .open {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 0.7rem;
    min-height: 56px;
    padding: 0;
    font: inherit;
    text-align: left;
    color: inherit;
    background: none;
    border: 0;
  }
  button.open {
    cursor: pointer;
  }
  .remove {
    flex: none;
  }
  .well {
    display: grid;
    place-items: center;
    flex: none;
    width: 3.2rem;
    height: 3.2rem;
  }
  /* The record type's icon: a clear glass circle that is no control. */
  .glyph {
    display: grid;
    place-items: center;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
    color: var(--text);
  }
  .glyph svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }
  .body {
    flex: none;
    width: 52px;
  }
  .title {
    font-size: var(--fs-row);
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .meta,
  .preview {
    font-size: var(--fs-meta);
    color: var(--text-dim);
    overflow-wrap: anywhere;
  }
</style>
