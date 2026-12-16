import type { AreaId } from './area';
import type { DiaryEntry, Entry, KeyEvent } from './entry';
import { model as defaultModel, type Audience, type Concept, type FamilyId, type Model } from './model';

const DAY_MS = 86_400_000;
/** Days after which a past entry counts half as much when ranking suggestions. */
const HALF_LIFE_DAYS = 14;

const allowed = (c: Concept, audience: Audience): boolean => audience === 'adult' || c.level === 'core';

/**
 * The concepts to offer first in the quick log: the profile's recent and frequent ones,
 * topped up with the core concepts, one family at a time so the start is varied. When
 * the latest entry's main feeling is negative, its way-out feeling (`toward`) is
 * always among them.
 */
export function suggestConcepts(
  entries: readonly Entry[],
  audience: Audience,
  limit = 8,
  now = Date.now(),
  m: Model = defaultModel,
): string[] {
  const usable = new Map(m.concepts.filter((c) => allowed(c, audience)).map((c) => [c.id, c]));
  const score = new Map<string, number>();
  for (const e of entries) {
    const age = Math.max(0, now - e.time) / DAY_MS;
    for (const f of e.feelings) {
      if (usable.has(f.conceptId)) score.set(f.conceptId, (score.get(f.conceptId) ?? 0) + 1 + 2 ** (-age / HALF_LIFE_DAYS));
    }
  }
  const ranked = [...score.keys()].sort((a, b) => score.get(b)! - score.get(a)!);
  const out = ranked.slice(0, limit);
  const byFamily = new Map<FamilyId, Concept[]>();
  for (const c of usable.values()) {
    if (c.level === 'core' && !out.includes(c.id)) byFamily.set(c.family, [...(byFamily.get(c.family) ?? []), c]);
  }
  for (let round = 0; out.length < limit; round++) {
    let added = false;
    for (const list of byFamily.values()) {
      const next = list[round];
      if (next && out.length < limit) {
        out.push(next.id);
        added = true;
      }
    }
    if (!added) break;
  }
  const latest = entries.reduce<Entry | undefined>((a, e) => (!a || e.time > a.time ? e : a), undefined);
  const main = latest?.feelings.reduce<Entry['feelings'][number] | undefined>(
    (a, f) => (!a || f.intensity > a.intensity ? f : a),
    undefined,
  );
  const from = m.concepts.find((c) => c.id === main?.conceptId);
  if (from && from.valence < 0 && from.toward) {
    const way = usable.has(from.toward) ? from.toward : 'calm';
    return [...out.filter((id) => id !== way).slice(0, limit - 1), way];
  }
  return out;
}

/** Lower case without accents, so "obavy" finds "Obavy" and "uzkost" finds "úzkosť". */
export const fold = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();

/** Shared start that makes two words one stem ("unavena" and "unava", "curious" and "curiosity"). */
const STEM = 4;

const sameStem = (q: string, text: string): boolean =>
  q.length > STEM && text.split(/[\s,-]+/).some((w) => w.length > STEM && w.slice(0, STEM) === q.slice(0, STEM));

/** Concepts whose label or alias matches the query; the exact word first, then label matches. */
export function searchConcepts(
  query: string,
  audience: Audience,
  text: (key: string) => string,
  m: Model = defaultModel,
): string[] {
  const q = fold(query);
  if (!q) return [];
  const hits: { id: string; rank: number }[] = [];
  for (const c of m.concepts) {
    if (!allowed(c, audience)) continue;
    const label = fold(text(`concept.${c.id}.label`));
    const aliases = text(`concept.${c.id}.aliases`)
      .split(',')
      .map(fold)
      .filter(Boolean);
    let rank = 0;
    if (label === q) rank = 6;
    else if (aliases.includes(q)) rank = 5;
    else if (label.startsWith(q)) rank = 4;
    else if (label.includes(q)) rank = 3;
    else if (aliases.some((a) => a.startsWith(q))) rank = 2;
    else if (aliases.some((a) => a.includes(q))) rank = 1;
    else if (sameStem(q, label) || aliases.some((a) => sameStem(q, a))) rank = 0.5;
    if (rank) hits.push({ id: c.id, rank });
  }
  return hits.sort((a, b) => b.rank - a.rank).map((h) => h.id);
}

/** Body states (tired, hungry, ...) whose label starts or contains the query. */
export function searchBodyStates(query: string, text: (key: string) => string, m: Model = defaultModel): string[] {
  const q = fold(query);
  if (!q) return [];
  return m.bodyStates
    .filter((b) => {
      const label = fold(text(`body.${b.id}.label`));
      const aliases = (text(`body.${b.id}.aliases`) || '').split(',').map(fold).filter(Boolean);
      return b.kind === 'body' && (label.includes(q) || sameStem(q, label) || aliases.some((a) => a.startsWith(q) || sameStem(q, a)));
    })
    .map((b) => b.id);
}

export interface JournalFilter {
  family?: FamilyId;
  conceptId?: string;
  tag?: string;
  area?: AreaId;
  /** Inclusive epoch milliseconds. */
  from?: number;
  /** Words that must all appear in the note, tag or diary text, accents and case ignored. */
  text?: string;
}

/** Whether every word of the query appears in one of the texts. */
export function matchesText(query: string, ...texts: (string | undefined)[]): boolean {
  const words = fold(query).split(/\s+/).filter(Boolean);
  const hay = fold(texts.filter(Boolean).join(' '));
  return words.every((w) => hay.includes(w));
}

/** Entries that satisfy every given criterion. */
export function filterEntries(entries: readonly Entry[], f: JournalFilter, m: Model = defaultModel): Entry[] {
  const familyOf = new Map(m.concepts.map((c) => [c.id, c.family]));
  return entries.filter(
    (e) =>
      (f.from === undefined || e.time >= f.from) &&
      (!f.text || matchesText(f.text, e.note, e.tag, e.areaOther)) &&
      (f.tag === undefined || e.tag === f.tag) &&
      (f.area === undefined || !!e.areas?.includes(f.area)) &&
      (f.conceptId === undefined || e.feelings.some((x) => x.conceptId === f.conceptId)) &&
      (f.family === undefined || e.feelings.some((x) => familyOf.get(x.conceptId) === f.family)),
  );
}

/**
 * Diary pages that satisfy the filter: they carry no feeling, tag or area, so any of those
 * criteria hides them; the text is searched only in memory, after the page was opened.
 */
export function filterDiary(pages: readonly DiaryEntry[], f: JournalFilter): DiaryEntry[] {
  if (f.family || f.conceptId || f.tag || f.area) return [];
  return pages.filter((p) => (f.from === undefined || p.time >= f.from) && (!f.text || matchesText(f.text, p.text)));
}

export type TimelineItem = { kind: 'entry'; entry: Entry } | { kind: 'event'; event: KeyEvent };

export interface Day {
  /** Local calendar day, `YYYY-MM-DD`. */
  key: string;
  /** Start of that day, local time, epoch milliseconds. */
  start: number;
  items: TimelineItem[];
}

const itemTime = (i: TimelineItem): number => (i.kind === 'entry' ? i.entry.time : i.event.time);

export function dayKey(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** Entries and events merged, newest first, grouped by local day; empty days do not appear. */
export function groupByDay(entries: readonly Entry[], events: readonly KeyEvent[]): Day[] {
  const items: TimelineItem[] = [
    ...entries.map((entry): TimelineItem => ({ kind: 'entry', entry })),
    ...events.map((event): TimelineItem => ({ kind: 'event', event })),
  ].sort((a, b) => itemTime(b) - itemTime(a));
  const days: Day[] = [];
  for (const item of items) {
    const key = dayKey(itemTime(item));
    const last = days[days.length - 1];
    if (last?.key === key) last.items.push(item);
    else {
      const d = new Date(itemTime(item));
      days.push({ key, start: new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(), items: [item] });
    }
  }
  return days;
}

/** The concept ids with how often each came, in order of first appearance. */
export function countConcepts(ids: readonly string[]): { id: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
  return [...counts].map(([id, count]) => ({ id, count }));
}
