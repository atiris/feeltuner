import { hasFeelings, type Entry } from './entry';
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

const conceptDistricts = new WeakMap<Model, Map<string, string>>();

/** The district of every concept that has one, built once per model. */
function districtsOf(m: Model): Map<string, string> {
  let map = conceptDistricts.get(m);
  if (!map) {
    map = new Map();
    for (const c of m.concepts) {
      const d = districtOf(m, c);
      if (d) map.set(c.id, d.id);
    }
    conceptDistricts.set(m, map);
  }
  return map;
}

const decay = (ms: number): number => Math.exp(-ms / DAY_MS / DECAY_DAYS);

/**
 * District weights at each of the ascending moments: intensity-weighted feelings of
 * earlier entries, decaying exponentially. One pass over the entries: the weights of
 * one moment decay into the next, so a long history costs entries + moments, not their product.
 */
export function districtWeightsAt(entries: readonly Entry[], moments: readonly number[], m: Model = defaultModel): Map<string, number>[] {
  const of = districtsOf(m);
  const sorted = entries.filter((e) => e.deletedAt === undefined).sort((a, b) => a.time - b.time);
  const out: Map<string, number>[] = [];
  const weights = new Map<string, number>();
  let i = 0;
  let prev: number | null = null;
  for (const at of moments) {
    if (prev !== null) {
      const k = decay(at - prev);
      for (const [d, w] of weights) weights.set(d, w * k);
    }
    for (; i < sorted.length && sorted[i]!.time <= at; i++) {
      const e = sorted[i]!;
      const k = decay(at - e.time);
      for (const f of e.feelings) {
        const d = of.get(f.conceptId);
        if (d) weights.set(d, (weights.get(d) ?? 0) + f.intensity * k);
      }
    }
    prev = at;
    out.push(new Map(weights));
  }
  return out;
}

export const districtWeights = (entries: readonly Entry[], at: number, m: Model = defaultModel): Map<string, number> =>
  districtWeightsAt(entries, [at], m)[0]!;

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
  const live = entries.filter((e) => e.deletedAt === undefined && e.time <= now && hasFeelings(e));
  if (!live.length) return { days: [], moves: [] };
  const days: DayDistrict[] = [];
  const moves: DistrictMove[] = [];
  let stay = '';
  let candidate: { id: string; since: number; count: number } | null = null;
  const end = dayStart(now);
  const starts: number[] = [];
  for (let day = dayStart(Math.min(...live.map((e) => e.time))); day <= end; day = nextDay(day)) starts.push(day);
  const all = districtWeightsAt(
    live,
    starts.map((day) => Math.min(nextDay(day) - 1, now)),
    m,
  );
  for (const [n, day] of starts.entries()) {
    const weights = all[n]!;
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
