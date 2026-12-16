import { cutText, type Entry } from './entry';

/** The areas a day can be rated in; `overall` is always rated. */
export const DAY_AREAS = ['overall', 'partner', 'kids', 'family', 'work', 'around', 'health', 'me', 'calm', 'focus', 'sex'] as const;
export type DayArea = (typeof DAY_AREAS)[number];

/** What a profile rates when it has not chosen in Fine-tuning. */
export const DEFAULT_DAY_AREAS: readonly DayArea[] = ['overall', 'partner', 'kids', 'work', 'around'];

/** The areas of mental load, turned on with the feature `parking`: inner calm and focus, higher is better. */
export const LOAD_AREAS: readonly DayArea[] = ['calm', 'focus'];

/** The area that exists only with "record sex" on; its rating is private. */
export const SEX_AREA: DayArea = 'sex';

/** The areas Fine-tuning offers to choose from. */
export const offeredDayAreas = (sex: boolean): readonly DayArea[] => DAY_AREAS.filter((a) => sex || a !== SEX_AREA);

export const DAY_VALUE_MAX = 9;
export const DAY_NOTE_MAX = 280;

/** One area's digit of the day, 0-9, with an optional short note. */
export interface DayRating {
  area: DayArea;
  value: number;
  note?: string;
}

export const isDayArea = (v: unknown): v is DayArea => (DAY_AREAS as readonly unknown[]).includes(v);

/** A local calendar date `YYYY-MM-DD`. */
export const isDayKey = (v: unknown): v is string =>
  typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && dayStart(v) !== null;

const pad = (n: number): string => String(n).padStart(2, '0');

/** The local date of the time, `YYYY-MM-DD`. */
export function dayKeyOf(time: number): string {
  const d = new Date(time);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Local midnight of the date, or null when it is not a real date. */
function dayStart(day: string): number | null {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  const at = new Date(y, m - 1, d);
  return at.getFullYear() === y && at.getMonth() === m - 1 && at.getDate() === d ? at.getTime() : null;
}

/** The date one day before or after. */
export function shiftDay(day: string, by: number): string {
  const [y, m, d] = day.split('-').map(Number) as [number, number, number];
  return dayKeyOf(new Date(y, m - 1, d + by, 12).getTime());
}

/** The id of a profile's record of the date: one per date, so saving it again replaces it. */
export const dayEntryId = (profileId: string, day: string): string => `${profileId}:day:${day}`;

/** When the day record sits on the timeline: now for today, the evening of a past day. */
export function dayTime(day: string, now: number): number {
  if (dayKeyOf(now) === day) return now;
  return (dayStart(day) ?? now) + 20 * 3_600_000;
}

/** The day record of a profile's date: its fixed id makes a second save replace the first. */
export function dayRecord(profileId: string, day: string, ratings: readonly DayRating[], now: number): Entry {
  return {
    id: dayEntryId(profileId, day),
    profileId,
    kind: 'day',
    time: dayTime(day, now),
    feelings: [],
    bodyStates: [],
    body: [],
    tag: '',
    note: '',
    shareLevel: 'private',
    day,
    ratings: cleanRatings(ratings),
  };
}

/** Valid ratings, one per area in `DAY_AREAS` order, notes trimmed and cut. */
export function cleanRatings(raw: unknown): DayRating[] {
  if (!Array.isArray(raw)) return [];
  const by = new Map<DayArea, DayRating>();
  for (const x of raw) {
    if (typeof x !== 'object' || x === null) continue;
    const { area, value, note } = x as Record<string, unknown>;
    if (!isDayArea(area) || by.has(area) || typeof value !== 'number' || !Number.isInteger(value)) continue;
    if (value < 0 || value > DAY_VALUE_MAX) continue;
    const text = typeof note === 'string' ? cutText(note.trim(), DAY_NOTE_MAX) : '';
    by.set(area, text ? { area, value, note: text } : { area, value });
  }
  return DAY_AREAS.flatMap((a) => by.get(a) ?? []);
}

/** A day is complete once it has an overall digit. */
export const hasOverall = (ratings: readonly DayRating[]): boolean => ratings.some((r) => r.area === 'overall');

/** The profile's chosen areas, valid and with `overall` first; the defaults when none are set; `sex` only when on. */
export function dayAreasOf(chosen: readonly unknown[] | undefined, sex = false): DayArea[] {
  const list = (chosen ?? DEFAULT_DAY_AREAS).filter(isDayArea).filter((a) => sex || a !== SEX_AREA);
  return ['overall', ...DAY_AREAS.filter((a) => a !== 'overall' && list.includes(a))];
}

export interface DayPoint {
  day: string;
  value: number;
}

/** Per area, its digits over the given day records, oldest first; only areas that were rated. */
export function dayLines(days: readonly { day?: string; ratings?: DayRating[]; deletedAt?: number }[]): Map<DayArea, DayPoint[]> {
  const lines = new Map<DayArea, DayPoint[]>();
  const live = days.filter((d) => d.deletedAt === undefined && d.day).sort((a, b) => (a.day! < b.day! ? -1 : 1));
  for (const d of live) {
    for (const r of d.ratings ?? []) lines.set(r.area, [...(lines.get(r.area) ?? []), { day: d.day!, value: r.value }]);
  }
  return new Map(DAY_AREAS.flatMap((a) => (lines.has(a) ? [[a, lines.get(a)!] as const] : [])));
}
