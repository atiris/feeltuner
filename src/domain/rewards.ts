import { currentDistrict, nextDay } from './districts';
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
  const days: DayReward[] = [];
  for (const [key, list] of byDay) {
    const sums = new Map<string, number>();
    for (const e of list) for (const f of e.feelings) sums.set(f.conceptId, (sums.get(f.conceptId) ?? 0) + f.intensity);
    const tint = [...sums].map(([conceptId, weight]) => ({ conceptId, weight })).sort((a, b) => b.weight - a.weight);
    const end = nextDay(list[0]!.time) - 1;
    days.push({
      key,
      tint,
      face: family.get(tint[0]!.conceptId) ?? m.families[0]!.id,
      district: currentDistrict(live, end, m),
      seed: seedOf(key),
    });
  }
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
