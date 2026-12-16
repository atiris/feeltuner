import { conceptColor, model as defaultModel, type Blend, type Model } from './model';
import type { AreaId, PlaceId } from './area';
import type { BodyMark } from './body';
import type { ShareLevel } from './share';

export const INTENSITY_MIN = 1;
export const INTENSITY_MAX = 5;
export const INTENSITY_DEFAULT = 3;
/** The longest note anywhere: entries, events, the intimate diary, imports and shared snapshots. */
export const NOTE_MAX = 2000;

/** The first `max` code units of a text, never ending in half of an emoji (a lone high surrogate). */
export function cutText(text: string, max = NOTE_MAX): string {
  if (text.length <= max) return text;
  const code = text.charCodeAt(max - 1);
  return text.slice(0, code >= 0xd800 && code <= 0xdbff ? max - 1 : max);
}

export interface Feeling {
  conceptId: string;
  /** 1..5 */
  intensity: number;
}

/** One saved moment; concept ids only, so a language switch never breaks history. */
export interface Entry {
  id: string;
  profileId: string;
  /** Epoch milliseconds. */
  time: number;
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
  /** "Did it help?" taps of the what-now steps, by `helpedKey`; local only. */
  helped?: Record<string, boolean>;
  /** Epoch milliseconds of a soft delete; the record stays until it is purged. */
  deletedAt?: number;
}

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
