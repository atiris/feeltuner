<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEvents, listRecords, saveEvent, setEntryDeleted, setEventDeleted, updateEntry } from '../data/entries';
  import { AREAS, type AreaId } from '../domain/area';
  import { cutText, diaryTitle, moodOf, type DiaryEntry, type Entry, type KeyEvent } from '../domain/entry';
  import BodyFigure from './BodyFigure.svelte';
  import { markFills, sideFor } from './body-figure';
  import { filterDiary, filterEntries, groupByDay, type JournalFilter } from '../domain/journal';
  import { listDiary } from '../data/private-store';
  import DiaryRecord from './kinds/DiaryRecord.svelte';
  import { featureOn } from './profile-state.svelte';
  import { activeId, isGuest, session } from './session.svelte';
  import { FAMILY_IDS, model, type FamilyId } from '../domain/model';
  import { dock } from './dock-state.svelte';
  import { dotSize } from './drop-style';
  import DropDot from './DropDot.svelte';
  import EntrySheet from './EntrySheet.svelte';
  import PrivateRecords from './PrivateRecords.svelte';
  import EventSheet from './EventSheet.svelte';
  import WhatNow from './WhatNow.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
import { conceptLabel } from './concept-label';
  import Pond, { type PondPool } from './Pond.svelte';
  import { composer, openComposer, openDayRecord } from './composer-state.svelte';
  import { shareOut } from './share-out';
  import { ATMOSPHERE, isCircle, type Circle } from '../domain/people';
  import { loadPeople, personName } from './people-list.svelte';
  import { pourIntoDrop } from './stage.svelte';
  import { showToast } from './toast-state.svelte';

  const DAY_MS = 86_400_000;
  const RANGES = ['all', '7', '30', '90'] as const;
  type RangeId = (typeof RANGES)[number];

  const msg = (key: string): string => t(key as MessageKey);

  /** The empty journal's pond: faint, dim water where the first entries will float. */
  const GHOSTS: PondPool[] = [20, 15, 17].map((r) => ({ lab: [0.5, -0.015, -0.045], r }));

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
  let allPages = $state(false);
  let query = $state('');

  /** The personal diary is for grown-ups in their own profile. */
  const diaryOn = $derived(featureOn('diary') && !dock.kids && !isGuest());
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
  /** A few newest pages, all of them on request or while searching. */
  const PAGES_SHOWN = 3;
  const visiblePages = $derived(filterDiary(pages, filter));
  const listedPages = $derived(allPages || filter.text ? visiblePages : visiblePages.slice(0, PAGES_SHOWN));
  const visibleEvents = $derived(from === undefined ? events : events.filter((e) => e.time >= from));
  const days = $derived(groupByDay(visibleEntries, visibleEvents));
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

  async function load(): Promise<void> {
    try {
      const db = await getDb();
      [entries, events, pages] = await Promise.all([
        listRecords(db, activeId()),
        listEvents(db, activeId()),
        // Locked, the pages stay sealed: nothing to list.
        diaryOn ? listDiary(db, activeId()).catch(() => []) : Promise.resolve([]),
      ]);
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
      e.body.map((m) => `${msg(`bodymap.region.${m.region}`)} ${msg(`bodymap.sensation.${m.sensation}`)}`).join(', '),
    );
  /** The life areas said for an entry, the free text standing in for "other". */
  const areaNames = (e: Entry): string =>
    (e.areas ?? []).map((a) => (a === 'other' && e.areaOther ? e.areaOther : msg(`area.${a}`))).join(', ');
  /** A family or around record: who it is about, the scales given, the needs and the feelings. */
  function circleParts(e: Entry, circle: Circle): string[] {
    return [
      e.personId ? (personName(e.personId) ?? t('circle.deleted')) : msg(`circle.whole.${circle}`),
      ...ATMOSPHERE.flatMap((id) => (e.atmosphere?.[id] ? [`${msg(`atmosphere.${id}`)} ${e.atmosphere[id]}`] : [])),
      ...(e.needs ?? []).map((n) => msg(`need.${n}`)),
      ...e.feelings.map((f) => conceptLabel(f.conceptId)),
    ];
  }
  /** The one line a non-feeling record shows: a day its digits, a body its energy, sleep and pain, a circle its people. */
  function recordSummary(e: Entry): string {
    const fill = (key: string, from: string, to: string | number): string => msg(key).replace(from, String(to));
    const parts =
      e.kind === 'day'
        ? (e.ratings ?? []).map((r) => `${msg(`day.area.${r.area}`)} ${r.value}`)
        : isCircle(e.kind)
          ? circleParts(e, e.kind)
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
  const preview = (note: string): string => (note.length > 90 ? `${cutText(note, 90)}…` : note);

  function clearFilters(): void {
    family = '';
    conceptId = '';
    tag = '';
    area = '';
    range = 'all';
  }

  const pageDate = (time: number): string =>
    new Date(time).toLocaleDateString(currentLang(), {
      day: 'numeric',
      month: 'short',
      ...(new Date(time).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
    });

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

{#snippet recordText(e: Entry)}
  <span class="well"><span class="badge">{msg(`composer.kind.${e.kind}`)}</span></span>
  <span class="text">
    <span class="title" data-role="record-summary">{recordSummary(e)}</span>
    {#if e.kind !== 'day'}<span class="meta">{timeLabel(e.time)}</span>{/if}
  </span>
  {#if e.body.length}
    <span class="body" role="img" aria-label={bodyLabel(e)}>
      <BodyFigure side={sideFor(dock.kids, e.body.map((m) => m.region))} fills={markFills(e.body)} hue={0} height={44} kid={dock.kids} />
    </span>
  {/if}
{/snippet}

<div class="journal">
  <PrivateRecords />
  {#if entries.length || pages.length}
    <div class="bar">
      <input
        type="search"
        class="search"
        data-testid="journal-search"
        placeholder={t('journal.search')}
        aria-label={t('journal.search')}
        bind:value={query}
      />
      {#if entries.length}
        <button type="button" class="chip" aria-expanded={showFilters} onclick={() => (showFilters = !showFilters)}>
          {t('journal.filters')}{active ? ' •' : ''}
        </button>
        <button type="button" class="chip" onclick={addEvent}>{t('journal.addEvent')}</button>
      {/if}
    </div>
  {/if}

  {#if visiblePages.length}
    <section class="diary" data-testid="journal-diary" aria-labelledby="journal-diary-title">
      <h3 id="journal-diary-title">{t('diary.title')}</h3>
      <ul>
        {#each listedPages as p (p.id)}
          <li>
            <button type="button" class="row page" data-page={p.id} onclick={() => (openPage = p)}>
              <span class="text">
                <span class="title">{preview(diaryTitle(p.text))}</span>
                <span class="meta">{pageDate(p.time)}</span>
              </span>
              {#if session.profile.pin}
                <svg class="lock" viewBox="0 0 24 24" role="img" aria-label={t('diary.sealed')}><path d="M7 11V8a5 5 0 0 1 10 0v3M5.5 11h13v9h-13z" /></svg>
              {/if}
            </button>
          </li>
        {/each}
      </ul>
      {#if listedPages.length < visiblePages.length}
        <button type="button" class="chip soft" onclick={() => (allPages = true)}>
          {t('diary.all').replace('{n}', String(visiblePages.length))}
        </button>
      {/if}
    </section>
  {/if}

  {#if entries.length && showFilters}
    <div class="filters">
      <label>
        {t('journal.filter.family')}
        <select bind:value={family}>
          <option value="">{t('journal.filter.any')}</option>
          {#each FAMILY_IDS as f (f)}
            <option value={f}>{msg(`family.${f}.name`)}</option>
          {/each}
        </select>
      </label>
      <label>
        {t('journal.filter.concept')}
        <select bind:value={conceptId}>
          <option value="">{t('journal.filter.any')}</option>
          {#each conceptIds as id (id)}
            <option value={id}>{conceptLabel(id)}</option>
          {/each}
        </select>
      </label>
      <label>
        {t('journal.filter.tag')}
        <select bind:value={tag}>
          <option value="">{t('journal.filter.any')}</option>
          {#each tags as value (value)}
            <option {value}>{value}</option>
          {/each}
        </select>
      </label>
      <label>
        {t('journal.filter.area')}
        <select bind:value={area} data-testid="filter-area">
          <option value="">{t('journal.filter.any')}</option>
          {#each AREAS as value (value)}
            <option {value}>{t(`area.${value}` as MessageKey)}</option>
          {/each}
        </select>
      </label>
      <label>
        {t('journal.filter.range')}
        <select bind:value={range}>
          {#each RANGES as r (r)}
            <option value={r}>{msg(`journal.range.${r}`)}</option>
          {/each}
        </select>
      </label>
      {#if active}
        <button type="button" class="chip soft" onclick={clearFilters}>{t('journal.clearFilters')}</button>
      {/if}
    </div>
  {/if}

  {#if failed}
    <p class="note" role="alert">{t('journal.error')}</p>
  {:else if loaded && (entries.length || events.length || pages.length) && !days.length && !visiblePages.length}
    <p class="note">{t('journal.noMatch')}</p>
  {:else if loaded && !days.length && !pages.length}
    <div class="empty" data-testid="journal-empty">
      <p class="note">{t('journal.empty')}</p>
      <button type="button" class="chip pill" onclick={openComposer}>{t('journal.logFirst')}</button>
      <Pond pools={GHOSTS} />
    </div>
  {/if}

  <ol class="timeline">
    {#each pageDays as day (day.key)}
      <li class="day">
        <h3>{dayLabel(day.start)}</h3>
        <ul>
          {#each day.items as item (item.kind === 'entry' ? item.entry.id : item.event.id)}
            <li>
              {#if item.kind === 'entry' && item.entry.kind !== 'mind'}
                {@const e = item.entry}
                <div class="row record" data-entry={e.id} data-kind={e.kind}>
                  {#if e.kind === 'day' && e.day}
                    <button type="button" class="open" onclick={() => openDayRecord(e.day!)}>{@render recordText(e)}</button>
                  {:else}
                    <span class="open">{@render recordText(e)}</span>
                  {/if}
                  <button type="button" class="remove" aria-label={t('journal.record.remove')} onclick={() => removeEntry(e)}>×</button>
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
                      <BodyFigure
                        side={sideFor(dock.kids, e.body.map((m) => m.region))}
                        fills={markFills(e.body)}
                        hue={moodOf(e.feelings)?.hue ?? 0}
                        height={44}
                        kid={dock.kids}
                      />
                    </span>
                  {/if}
                </button>
              {:else}
                {@const ev = item.event}
                <button
                  type="button"
                  class="row event"
                  data-event={ev.id}
                  onclick={() => (openEvent = { event: ev, isNew: false })}
                >
                  <span class="well" aria-hidden="true">
                    <svg viewBox="0 0 24 24"><path d="M12 21s-6-5.3-6-10a6 6 0 0 1 12 0c0 4.700-6 10-6 10zM12 11m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0" /></svg>
                  </span>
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
    <button type="button" class="chip soft older" {@attach nearEnd} onclick={showOlder}>{t('journal.older')}</button>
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
    max-width: 44rem;
    margin-top: 0.6rem;
  }
  .bar,
  .filters {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .filters {
    padding: 0.8rem;
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.14);
    background: rgb(255 255 255 / 0.05);
  }
  .filters label {
    display: flex;
    flex-direction: column;
    gap: 0.2rem;
    flex: 1 1 8rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  select {
    font: inherit;
    color: var(--text);
    padding: 0.5rem 0.6rem;
    border-radius: 0.8rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: var(--ink-2);
  }
  .chip {
    font: inherit;
    color: var(--text);
    min-height: 2.75rem;
    padding: 0 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.25);
    background: rgb(255 255 255 / 0.1);
    cursor: pointer;
  }
  .chip.soft {
    background: transparent;
  }
  .search {
    flex: 1 1 12rem;
    min-width: 0;
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.25);
    background: rgb(255 255 255 / 0.05);
  }
  .diary {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.3rem;
  }
  .diary h3 {
    margin: 0;
    font-size: var(--fs-0);
    font-weight: 600;
    color: var(--text-dim);
  }
  .diary ul {
    list-style: none;
    margin: 0;
    padding: 0;
    align-self: stretch;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }
  .page {
    min-height: 2.75rem;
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
  .empty :global(.pond) {
    align-self: stretch;
  }
  .pill {
    display: inline-flex;
    align-items: center;
    font-weight: 600;
    text-decoration: none;
    border-color: color-mix(in oklab, var(--c-calm) 60%, transparent);
    background: color-mix(in oklab, var(--c-calm) 22%, transparent);
  }
  .timeline,
  .timeline ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .day h3 {
    margin: 0.8rem 0 0.3rem;
    font-size: var(--fs-0);
    font-weight: 600;
    color: var(--text-dim);
  }
  .timeline ul {
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
    padding-left: 0.6rem;
    border-left: 1px solid rgb(255 255 255 / 0.14);
  }
  .row {
    width: 100%;
    display: flex;
    align-items: center;
    gap: 0.7rem;
    padding: 0.4rem 0.6rem;
    font: inherit;
    text-align: left;
    color: var(--text);
    border-radius: 1.1rem;
    border: 1px solid transparent;
    background: rgb(255 255 255 / 0.04);
    cursor: pointer;
  }
  .row:hover,
  .row:focus-visible {
    border-color: rgb(255 255 255 / 0.25);
  }
  .record {
    gap: 0.3rem;
  }
  .open {
    flex: 1;
    display: flex;
    align-items: center;
    gap: 0.7rem;
    min-height: 2.75rem;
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
  .badge {
    padding: 0.15rem 0.5rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 999px;
  }
  .remove {
    flex: none;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    font: inherit;
    font-size: 1.3rem;
    color: var(--text-dim);
    background: none;
    border: 0;
    border-radius: 50%;
    cursor: pointer;
  }
  .well {
    display: grid;
    place-items: center;
    flex: none;
    width: 3.2rem;
    height: 3.2rem;
  }
  .text {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }
  .body {
    flex: none;
  }
  .title {
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  .meta,
  .preview {
    font-size: var(--fs-0);
    color: var(--text-dim);
    overflow-wrap: anywhere;
  }
  .event {
    background: color-mix(in oklab, var(--c-approach) 14%, transparent);
    border-color: color-mix(in oklab, var(--c-approach) 40%, transparent);
  }
  svg {
    width: 1.7rem;
    height: 1.7rem;
    fill: none;
    stroke: var(--c-approach);
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
