import { DAY_VALUE_MAX, dayKeyOf, isDayKey, shiftDay } from './day';
import { cutText } from './entry';
import type { Entry } from './entry';

/** Environment chips of a day record: one tap each, no measuring. */
export const ENV_CHIPS = ['daylight', 'outside', 'nature', 'movement', 'new_place', 'screens'] as const;
export type EnvChip = (typeof ENV_CHIPS)[number];
export const isEnvChip = (v: unknown): v is EnvChip => (ENV_CHIPS as readonly unknown[]).includes(v);

/** Valid chips of a record in `ENV_CHIPS` order, no duplicates. */
export function cleanEnv(raw: unknown): EnvChip[] {
  const list = Array.isArray(raw) ? raw : [];
  return ENV_CHIPS.filter((c) => list.includes(c));
}

/** Adds the chip, or removes it when it is already there. */
export const toggleEnv = (env: readonly EnvChip[], chip: EnvChip): EnvChip[] =>
  cleanEnv(env.includes(chip) ? env.filter((c) => c !== chip) : [...env, chip]);

/** The values a profile picks from; labels live in the locales. */
export const VALUES = [
  'family',
  'health',
  'honesty',
  'freedom',
  'growth',
  'kindness',
  'creativity',
  'calm',
  'fun',
  'courage',
  'faith',
  'nature',
  'learning',
  'security',
  'work_done_well',
  'friendship',
  'love',
  'justice',
  'independence',
  'community',
] as const;
export type ValueId = (typeof VALUES)[number];
export const isValueId = (v: unknown): v is ValueId => (VALUES as readonly unknown[]).includes(v);
export const VALUES_MIN = 3;
export const VALUES_MAX = 5;
export const COMPASS_NOTE_MAX = 280;
/** A value scored at or below this is "low" for the advice. */
export const VALUE_LOW = 3;

/** The chosen values: valid, no duplicates, in the order chosen, at most `VALUES_MAX`. */
export function cleanValues(raw: unknown): ValueId[] {
  const list = Array.isArray(raw) ? raw : [];
  return [...new Set(list.filter(isValueId))].slice(0, VALUES_MAX);
}

/** How many more values the compass needs before it is offered; 0 once `VALUES_MIN` are chosen. */
export const valuesMissing = (raw: unknown): number => Math.max(0, VALUES_MIN - cleanValues(raw).length);

/** Adds the value (while there is room) or removes it. */
export const toggleValue = (values: readonly ValueId[], id: ValueId): ValueId[] =>
  values.includes(id) ? values.filter((v) => v !== id) : cleanValues([...values, id]);

export interface ValueScore {
  value: ValueId;
  /** 0-9 */
  score: number;
}

/** One answer to "Did I live in line with what matters to me?". */
export interface CompassRecord {
  id: string;
  profileId: string;
  /** Epoch milliseconds. */
  time: number;
  /** Local calendar day, `YYYY-MM-DD`. */
  day: string;
  scores: ValueScore[];
  note?: string;
}

/** Valid scores, one per value, in the order given. */
export function cleanScores(raw: unknown): ValueScore[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ValueScore[] = [];
  for (const x of raw) {
    if (typeof x !== 'object' || x === null) continue;
    const { value, score } = x as Record<string, unknown>;
    if (!isValueId(value) || seen.has(value) || typeof score !== 'number' || !Number.isInteger(score)) continue;
    if (score < 0 || score > DAY_VALUE_MAX) continue;
    seen.add(value);
    out.push({ value, score });
  }
  return out;
}

/** A new record; null when no value is scored. The note is trimmed and cut. */
export function compassRecord(
  id: string,
  profileId: string,
  scores: readonly ValueScore[],
  note: string,
  now: number,
): CompassRecord | null {
  const clean = cleanScores(scores);
  if (!clean.length) return null;
  const text = cutText(note.trim(), COMPASS_NOTE_MAX);
  return { id, profileId, time: now, day: dayKeyOf(now), scores: clean, ...(text ? { note: text } : {}) };
}

/** Rebuilds a stored record, ignoring anything unknown; null when it is not one. */
export function parseCompass(raw: unknown): CompassRecord | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.profileId !== 'string' || typeof r.time !== 'number' || !Number.isFinite(r.time)) return null;
  if (!isDayKey(r.day)) return null;
  const scores = cleanScores(r.scores);
  if (!scores.length) return null;
  const note = typeof r.note === 'string' ? cutText(r.note.trim(), COMPASS_NOTE_MAX) : '';
  return { id: r.id, profileId: r.profileId, time: r.time, day: r.day, scores, ...(note ? { note } : {}) };
}

/** The latest record of each day, oldest first. */
export function latestPerDay(records: readonly CompassRecord[]): CompassRecord[] {
  const by = new Map<string, CompassRecord>();
  for (const r of records) {
    const was = by.get(r.day);
    if (!was || r.time >= was.time) by.set(r.day, r);
  }
  return [...by.values()].sort((a, b) => a.time - b.time);
}

/** Sunday is 0, as `Date#getDay`. */
export const DEFAULT_COMPASS_DAY = 0;
export const isCompassDay = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0 && v <= 6;

/**
 * The weekly bead is due on the profile's chosen weekday when no record was made in the
 * last 7 days (today included); it ends with the record or at midnight. Nothing is counted.
 */
export function compassDue(records: readonly CompassRecord[], compassDay: number | undefined, now: number): boolean {
  const today = dayKeyOf(now);
  if (new Date(now).getDay() !== (compassDay ?? DEFAULT_COMPASS_DAY)) return false;
  const from = shiftDay(today, -6);
  return !records.some((r) => r.day >= from && r.day <= today);
}

/** The value of the latest record scored lowest (the first of equal ones); undefined without a record. */
export function lowestValue(records: readonly CompassRecord[]): ValueScore | undefined {
  const last = latestPerDay(records).at(-1);
  if (!last) return undefined;
  return last.scores.reduce((a, b) => (b.score < a.score ? b : a));
}

/** The advice signals of the compass: the lowest value and, at 3 or below, `valueLow`. */
export function compassSignals(records: readonly CompassRecord[]): { lowestValue?: ValueScore; valueLow?: ValueId } {
  const lowest = lowestValue(records);
  if (!lowest) return {};
  return { lowestValue: lowest, ...(lowest.score <= VALUE_LOW ? { valueLow: lowest.value } : {}) };
}

/** The chips recorded on the day records of the last 3 days; undefined when none of them has any. */
export function recentEnv(records: readonly Pick<Entry, 'kind' | 'day' | 'env' | 'deletedAt'>[], now: number): EnvChip[] | undefined {
  const today = dayKeyOf(now);
  const from = shiftDay(today, -2);
  const chips = new Set<EnvChip>();
  for (const e of records) {
    if (e.kind !== 'day' || e.deletedAt !== undefined || !e.day || e.day < from || e.day > today) continue;
    for (const c of e.env ?? []) chips.add(c);
  }
  return chips.size ? ENV_CHIPS.filter((c) => chips.has(c)) : undefined;
}

export interface CompassPoint {
  /** The Monday of the week, `YYYY-MM-DD`. */
  week: string;
  /** Mean of the week's daily latest scores, 0-9, one decimal. */
  mean: number;
}

const mondayOf = (day: string): string => {
  const dow = new Date(`${day}T12:00:00`).getDay();
  return shiftDay(day, -((dow + 6) % 7));
};

/** One value's line over the weeks, oldest first; weeks without a score are left out. */
export function compassLine(records: readonly CompassRecord[], value: ValueId): CompassPoint[] {
  const weeks = new Map<string, number[]>();
  for (const r of latestPerDay(records)) {
    const s = r.scores.find((x) => x.value === value);
    if (s) weeks.set(mondayOf(r.day), [...(weeks.get(mondayOf(r.day)) ?? []), s.score]);
  }
  return [...weeks]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([week, xs]) => ({ week, mean: Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 }));
}
