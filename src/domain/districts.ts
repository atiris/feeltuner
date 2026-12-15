import type { Entry } from './entry';
import { districtOf, model as defaultModel, type FamilyId, type Model } from './model';

const DAY_MS = 86_400_000;
/** E-folding time of an entry's weight: after this many days it counts 1/e as much. */
export const DECAY_DAYS = 7;
/** Days a new district must hold before a move is recorded. */
export const MOVE_DAYS = 2;

export const dayStart = (time: number): number => {
  const d = new Date(time);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
};

/** Start of the next local day; unlike `+ 24 h` it is right across a clock change. */
export const nextDay = (start: number): number => {
  const d = new Date(start);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
};

/** District weight at a moment: intensity-weighted feelings of earlier entries, decaying exponentially. */
export function districtWeights(entries: readonly Entry[], at: number, m: Model = defaultModel): Map<string, number> {
  const byId = new Map(m.concepts.map((c) => [c.id, c]));
  const weights = new Map<string, number>();
  for (const e of entries) {
    if (e.time > at || e.deletedAt !== undefined) continue;
    const decay = Math.exp(-(at - e.time) / DAY_MS / DECAY_DAYS);
    for (const f of e.feelings) {
      const c = byId.get(f.conceptId);
      const d = c && districtOf(m, c);
      if (d) weights.set(d.id, (weights.get(d.id) ?? 0) + f.intensity * decay);
    }
  }
  return weights;
}

/** The heaviest district; the model order breaks a tie. Null without any entry. */
export function dominant(weights: ReadonlyMap<string, number>, m: Model = defaultModel): string | null {
  let best: string | null = null;
  let top = 0;
  for (const d of m.districts) {
    const w = weights.get(d.id) ?? 0;
    if (w > top) {
      best = d.id;
      top = w;
    }
  }
  return best;
}

export const currentDistrict = (entries: readonly Entry[], at: number, m: Model = defaultModel): string | null =>
  dominant(districtWeights(entries, at, m), m);

/**
 * Where the "me" drop rests on the map (0..1): in the dominant district, leaning a
 * little toward the weighted center of all districts so its path is smooth.
 */
export function dropPosition(weights: ReadonlyMap<string, number>, m: Model = defaultModel): { x: number; y: number } | null {
  const lead = dominant(weights, m);
  if (!lead) return null;
  let sum = 0;
  let cx = 0;
  let cy = 0;
  for (const d of m.districts) {
    const w = weights.get(d.id) ?? 0;
    sum += w;
    cx += w * d.position.x;
    cy += w * d.position.y;
  }
  const home = m.districts.find((d) => d.id === lead)!.position;
  return { x: home.x + 0.35 * (cx / sum - home.x), y: home.y + 0.35 * (cy / sum - home.y) };
}

export interface DayDistrict {
  /** Start of the local day. */
  day: number;
  /** The weighted district at the end of that day (the end of `now` for today). */
  district: string;
  /** The district the person was recorded in: changes only after `MOVE_DAYS` in a row. */
  settled: string;
  /** Weights behind `district`, for the drop's position. */
  weights: Map<string, number>;
}

export interface DistrictMove {
  /** Start of the first day in the new district. */
  at: number;
  from: string;
  to: string;
}

export interface DistrictHistory {
  days: DayDistrict[];
  moves: DistrictMove[];
}

/** Daily districts from the first entry to today, and the recorded moves between them. */
export function districtHistory(entries: readonly Entry[], now: number, m: Model = defaultModel): DistrictHistory {
  const live = entries.filter((e) => e.deletedAt === undefined && e.time <= now);
  if (!live.length) return { days: [], moves: [] };
  const days: DayDistrict[] = [];
  const moves: DistrictMove[] = [];
  let stay = '';
  let candidate: { id: string; since: number; count: number } | null = null;
  const end = dayStart(now);
  for (let day = dayStart(Math.min(...live.map((e) => e.time))); day <= end; day = nextDay(day)) {
    const weights = districtWeights(live, Math.min(nextDay(day) - 1, now), m);
    const district = dominant(weights, m);
    if (!district) continue;
    if (!stay) stay = district;
    else if (district === stay) candidate = null;
    else {
      const run: { id: string; since: number; count: number } =
        candidate?.id === district ? { ...candidate, count: candidate.count + 1 } : { id: district, since: day, count: 1 };
      candidate = run;
      if (run.count >= MOVE_DAYS) {
        moves.push({ at: run.since, from: stay, to: district });
        stay = district;
        candidate = null;
      }
    }
    days.push({ day, district, settled: stay, weights });
  }
  return { days, moves };
}

/** The family whose color paints a district: the first one its matcher names. */
export function districtFamily(id: string, m: Model = defaultModel): FamilyId {
  const d = m.districts.find((x) => x.id === id);
  return d?.match.families?.[0] ?? d?.match.any?.[0]?.families?.[0] ?? 'mixed';
}

/** Districts the person can realistically reach from here, nearest in the model first. */
export function nextDistricts(id: string, m: Model = defaultModel): string[] {
  return m.districts.find((d) => d.id === id)?.neighbors ?? [];
}
