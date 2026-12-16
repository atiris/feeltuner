import { areaUse, type AreaId } from './area';
import { topConcepts } from './stats';
import { districtWeightsAt, dominant, nextDay } from './districts';
import type { Entry } from './entry';
import { dayKey } from './journal';
import { model as defaultModel, type FamilyId, type Model } from './model';

/** The reward of one logged day: a dew drop (adult), a sticker (kids), a city light. */
export interface DayReward {
  /** Local calendar day, `YYYY-MM-DD`. */
  key: string;
  /** The day's feelings by summed intensity, heaviest first; the drop's tint. */
  tint: { conceptId: string; weight: number }[];
  /** Family of the heaviest feeling; the sticker's expression. */
  face: FamilyId;
  /** District that led at the end of the day; where its light sits. */
  district: string | null;
  /** Stable 32-bit number from the key; the drop's shape, so no two drops match. */
  seed: number;
}

/** A blend reached for the first time. */
export interface BlendFind {
  blendId: string;
  /** Local day it was first reached. */
  key: string;
}

export interface Rewards {
  /** Oldest first; days without a log simply have none. */
  days: DayReward[];
  /** In order of discovery. */
  blends: BlendFind[];
}

/** FNV-1a over the key. */
function seedOf(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

/**
 * Rewards derived from the given entries (one profile's), recomputed every time, so
 * an import, an edit or a delete keeps them right. Deleted entries and entries
 * without feelings earn nothing.
 */
export function rewards(entries: readonly Entry[], m: Model = defaultModel): Rewards {
  const live = entries.filter((e) => e.deletedAt === undefined && e.feelings.length > 0).sort((a, b) => a.time - b.time);
  const family = new Map(m.concepts.map((c) => [c.id, c.family]));
  const byDay = new Map<string, Entry[]>();
  for (const e of live) {
    const key = dayKey(e.time);
    byDay.set(key, [...(byDay.get(key) ?? []), e]);
  }
  const groups = [...byDay];
  const ends = districtWeightsAt(
    live,
    groups.map(([, list]) => nextDay(list[0]!.time) - 1),
    m,
  );
  const days: DayReward[] = groups.map(([key, list], i) => {
    const sums = new Map<string, number>();
    for (const e of list) for (const f of e.feelings) sums.set(f.conceptId, (sums.get(f.conceptId) ?? 0) + f.intensity);
    const tint = [...sums].map(([conceptId, weight]) => ({ conceptId, weight })).sort((a, b) => b.weight - a.weight);
    return {
      key,
      tint,
      face: family.get(tint[0]!.conceptId) ?? m.families[0]!.id,
      district: dominant(ends[i]!, m),
      seed: seedOf(key),
    };
  });
  const seen = new Set<string>();
  const blends: BlendFind[] = [];
  for (const e of live) {
    if (!e.blendId || seen.has(e.blendId)) continue;
    seen.add(e.blendId);
    blends.push({ blendId: e.blendId, key: dayKey(e.time) });
  }
  return { days, blends };
}

/** What a save just earned: compare the rewards before and after it. */
export function earned(before: Rewards, after: Rewards): { day: DayReward | null; blends: BlendFind[] } {
  const days = new Set(before.days.map((d) => d.key));
  const blends = new Set(before.blends.map((b) => b.blendId));
  return {
    day: after.days.find((d) => !days.has(d.key)) ?? null,
    blends: after.blends.filter((b) => !blends.has(b.blendId)),
  };
}

/** Days a city light stays on the map. */
export const LIGHT_DAYS = 60;
/** Days the "my time here" summary of a district looks back. */
export const TIME_HERE_DAYS = 90;

export interface CityLight {
  key: string;
  district: string;
  /** Spot inside the district's pool, -1..1 on both axes from its centre; fixed by the day, so it never moves. */
  dx: number;
  dy: number;
  /** 1 for the newest day, fading toward 0.3 at the edge of `LIGHT_DAYS`. */
  glow: number;
}

/** A day key as the start of that local day. */
const keyTime = (key: string): number => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y!, m! - 1, d).getTime();
};

/** The lights on the map as of `at`: one per logged day of the last `LIGHT_DAYS`, in the district that led it. */
export function cityLights(days: readonly DayReward[], at: number): CityLight[] {
  return days.flatMap((d) => {
    const age = Math.floor((at - keyTime(d.key)) / 86_400_000);
    if (!d.district || age < 0 || age >= LIGHT_DAYS) return [];
    const angle = ((d.seed & 0xffff) / 0xffff) * 2 * Math.PI;
    const reach = 0.3 + 0.5 * ((d.seed >>> 16) / 0xffff);
    return [{ key: d.key, district: d.district, dx: Math.cos(angle) * reach, dy: Math.sin(angle) * reach, glow: 1 - 0.7 * (age / LIGHT_DAYS) }];
  });
}

export interface TimeHere {
  /** Logged days that district led, in the last `TIME_HERE_DAYS`. */
  days: number;
  /** Start of the latest such day, null without one. */
  last: number | null;
  /** The feelings and areas most often logged on those days, at most two each. */
  feelings: string[];
  areas: AreaId[];
}

/** What my time in a district looked like: days, the last visit and what usually led there. */
export function timeHere(entries: readonly Entry[], districtId: string, at: number, m: Model = defaultModel): TimeHere {
  const mine = rewards(entries, m).days.filter((d) => {
    const age = (at - keyTime(d.key)) / 86_400_000;
    return d.district === districtId && age >= 0 && age < TIME_HERE_DAYS;
  });
  const keys = new Set(mine.map((d) => d.key));
  const onThose = entries.filter((e) => e.deletedAt === undefined && keys.has(dayKey(e.time)));
  return {
    days: mine.length,
    last: mine.length ? keyTime(mine[mine.length - 1]!.key) : null,
    feelings: topConcepts(onThose, 2).map((c) => c.conceptId),
    areas: [...areaUse(onThose)]
      .filter(([a]) => a !== 'unknown' && a !== 'other')
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 2)
      .map(([a]) => a),
  };
}
