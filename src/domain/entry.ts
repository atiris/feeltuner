import { conceptColor, model as defaultModel, type Blend, type Model } from './model';
import type { AreaId, PlaceId } from './area';
import type { BodyMark } from './body';
import { hasOverall, isDayKey, type DayRating } from './day';
import type { Atmosphere } from './people';
import type { ShareLevel } from './share';
import type { Source } from './sources';
import type { EnvChip } from './compass';

export const INTENSITY_MIN = 1;
export const INTENSITY_MAX = 5;
export const INTENSITY_DEFAULT = 3;
/** The longest note anywhere: entries, events, imports and shared snapshots. */
export const NOTE_MAX = 2000;

/** The first `max` code units of a text, never ending in half of an emoji (a lone high surrogate). */
export function cutText(text: string, max = NOTE_MAX): string {
  if (text.length <= max) return text;
  const code = text.charCodeAt(max - 1);
  return text.slice(0, code >= 0xd800 && code <= 0xdbff ? max - 1 : max);
}

/** A record's free note from untrusted input: trimmed and cut, '' when there is none. */
export const cleanNote = (v: unknown): string => (typeof v === 'string' ? cutText(v.trim()) : '');

export interface Feeling {
  conceptId: string;
  /** 1..5 */
  intensity: number;
}

/**
 * What a record is about (`.specify/home-and-records.md`, Record types). Only `mind`
 * needs a feeling; a new type is one more id here and one more row in the composer.
 */
export const ENTRY_KINDS = ['mind', 'body', 'people', 'day'] as const;
export type EntryKind = (typeof ENTRY_KINDS)[number];
export const isEntryKind = (v: unknown): v is EntryKind => (ENTRY_KINDS as readonly unknown[]).includes(v);

/** Sleep hours 0-14 in half hours; sleep quality and energy 1-5. */
export const SLEEP_HOURS_MAX = 14;
export const BODY_SCALE_MAX = 5;

/** One saved moment; concept ids only, so a language switch never breaks history. */
export interface Entry {
  id: string;
  profileId: string;
  kind: EntryKind;
  /** Epoch milliseconds. */
  time: number;
  /** At least one for `mind`; optional for `people`; none for `body` and `day`. */
  feelings: Feeling[];
  /** Curated blend of the two feelings, when they were blended and the pair is known. */
  blendId?: string;
  bodyStates: string[];
  /** Where in the body the feelings sit; several regions allowed, one mark each. */
  body: BodyMark[];
  /** Life areas the feeling comes from, ids from `AREAS`; absent when not said. */
  areas?: AreaId[];
  /** The short free text behind the area `other`. */
  areaOther?: string;
  /** Where the person was; private, never shared or sent to a model. */
  place?: PlaceId;
  tag: string;
  note: string;
  shareLevel: ShareLevel;
  /** "Let's talk about this": a request to the people the entry is shared with, only at level full. */
  talk?: true;
  /** "What helps me now" needs attached to the entry, ids from `NEEDS`. */
  needs?: string[];
  /** The profile that wrote this entry for someone else (a parent logging for a child). */
  loggedBy?: string;
  /** `body`: hours slept, 0-14 in half hours. */
  sleepHours?: number;
  /** `body`: how well, 1-5. */
  sleepQuality?: number;
  /** `body`: energy, 1-5. */
  energy?: number;
  /** `day`: the local date rated, `YYYY-MM-DD`; one record per date and profile. */
  day?: string;
  /** `day`: a digit per area, `overall` always there. */
  ratings?: DayRating[];
  /** `day`: the best moment of the day, up to `ANCHOR_MAX`. */
  anchor?: string;
  /** `day`: steps forward, up to `ANCHOR_ITEMS` texts of `ANCHOR_ITEM_MAX`. */
  wins?: string[];
  /** `day`: what the person is grateful for, like `wins`. */
  gratitude?: string[];
  /** `people`: the group (built-in id or own group id) the record is about. */
  groupId?: string;
  /** `people`: the one person of the group it is about; absent for the whole group. */
  personId?: string;
  /** `people`: warmth, tension, being heard and fairness, 1-5 each. */
  atmosphere?: Atmosphere;
  /** `day`: the environment chips of the day (daylight, outside, ...), one tap each. */
  env?: EnvChip[];
  /** What gave (+) or took (-) energy; any record but the diary and intimate ones, up to `SOURCES_MAX`. */
  sources?: Source[];
  /** Epoch milliseconds of a soft delete; the record stays until it is purged. */
  deletedAt?: number;
}

/** Whether the entry carries a feeling: only these move the city, the districts and the feeling stats. */
export const hasFeelings = (e: Pick<Entry, 'feelings'>): boolean => e.feelings.length > 0;

/** Whether the entry is complete for its kind: `mind` needs a feeling, `day` a date and an overall digit. */
export function isComplete(e: Entry): boolean {
  if (e.kind === 'mind') return hasFeelings(e);
  if (e.kind === 'day') return isDayKey(e.day) && hasOverall(e.ratings ?? []);
  if (e.kind === 'people') return Boolean(e.groupId);
  return true;
}

/** The day record's anchor rows: the best moment, wins and gratitude. */
export const ANCHOR_MAX = 200;
export const ANCHOR_ITEM_MAX = 120;
export const ANCHOR_ITEMS = 3;

const cleanTexts = (raw: unknown): string[] =>
  (Array.isArray(raw) ? raw : [])
    .flatMap((x) => (typeof x === 'string' && x.trim() ? [cutText(x.trim(), ANCHOR_ITEM_MAX)] : []))
    .slice(0, ANCHOR_ITEMS);

/** The day's anchor rows, only the non-empty valid ones. */
export function cleanAnchorRows(raw: Record<string, unknown>): Pick<Entry, 'anchor' | 'wins' | 'gratitude'> {
  const anchor = typeof raw.anchor === 'string' ? cutText(raw.anchor.trim(), ANCHOR_MAX) : '';
  const wins = cleanTexts(raw.wins);
  const gratitude = cleanTexts(raw.gratitude);
  return {
    ...(anchor ? { anchor } : {}),
    ...(wins.length ? { wins } : {}),
    ...(gratitude.length ? { gratitude } : {}),
  };
}

const inScale =(v: unknown, min: number, max: number, step = 1): number | undefined =>
  typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max && Number.isInteger(v / step) ? v : undefined;

/** The body record's sleep and energy, only the valid ones. */
export function cleanBodyLog(raw: Record<string, unknown>): Pick<Entry, 'sleepHours' | 'sleepQuality' | 'energy'> {
  const sleepHours = inScale(raw.sleepHours, 0, SLEEP_HOURS_MAX, 0.5);
  const sleepQuality = inScale(raw.sleepQuality, 1, BODY_SCALE_MAX);
  const energy = inScale(raw.energy, 1, BODY_SCALE_MAX);
  return {
    ...(sleepHours !== undefined ? { sleepHours } : {}),
    ...(sleepQuality !== undefined ? { sleepQuality } : {}),
    ...(energy !== undefined ? { energy } : {}),
  };
}

/** The longest personal diary text. */
export const DIARY_MAX = 20_000;

/**
 * One personal diary page: free text only, no ratings, feelings or share level. It lives
 * in the private store (sealed with the profile key when the profile has a PIN) and never
 * reaches a snapshot, a share, a kid or guest view or any model input.
 */
export interface DiaryEntry {
  id: string;
  /** Epoch milliseconds the page was started. */
  time: number;
  /** Epoch milliseconds of the latest save. */
  updated: number;
  text: string;
}

/** A clean page: the text cut to `DIARY_MAX`. */
export const diaryEntry = (id: string, time: number, updated: number, text: string): DiaryEntry => ({
  id,
  time,
  updated,
  text: cutText(text, DIARY_MAX),
});

/** Rebuilds a page from decrypted JSON, ignoring anything unknown. */
export function parseDiary(raw: unknown): DiaryEntry | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.time !== 'number' || !Number.isFinite(r.time) || typeof r.text !== 'string') return null;
  const updated = typeof r.updated === 'number' && Number.isFinite(r.updated) ? r.updated : r.time;
  return diaryEntry(r.id, r.time, updated, r.text);
}

/** The first non-empty line of a page, the journal's title for it. */
export const diaryTitle = (text: string): string =>
  text
    .split('\n')
    .map((l) => l.trim())
    .find(Boolean) ?? '';

/** A key event on the timeline: pinned to an entry, or standing alone. */
export interface KeyEvent {
  id: string;
  profileId: string;
  /** Epoch milliseconds. */
  time: number;
  title: string;
  note: string;
  /** The entry this event was pinned from, when there is one. */
  entryId?: string;
  /** Epoch milliseconds of a soft delete; the record stays until it is purged. */
  deletedAt?: number;
}

/** The latest entry's color and valence, kept in settings for the drop's tint and face. */
export interface Mood {
  hue: number;
  valence: number;
}

/** The hue of the strongest feeling and the intensity-weighted valence (-1..1). */
export function moodOf(feelings: readonly Feeling[], m: Model = defaultModel): Mood | null {
  const known = feelings.flatMap((f) => {
    const c = m.concepts.find((x) => x.id === f.conceptId);
    return c ? [{ c, intensity: f.intensity }] : [];
  });
  if (!known.length) return null;
  const lead = known.reduce((a, b) => (b.intensity > a.intensity ? b : a));
  const weight = known.reduce((s, k) => s + k.intensity, 0);
  return {
    hue: conceptColor(m, lead.c).h,
    valence: known.reduce((s, k) => s + (k.c.valence / 2) * k.intensity, 0) / weight,
  };
}

export const clampIntensity = (v: number): number =>
  Math.min(INTENSITY_MAX, Math.max(INTENSITY_MIN, Math.round(v)));

/** The curated blend of two concepts, in either order. */
export function blendOf(a: string, b: string, m: Model = defaultModel): Blend | undefined {
  return m.blends.find((x) => (x.pair[0] === a && x.pair[1] === b) || (x.pair[0] === b && x.pair[1] === a));
}
