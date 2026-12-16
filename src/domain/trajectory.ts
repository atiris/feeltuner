import { dayStart, type DistrictHistory } from './districts';
import { model as defaultModel, type Model } from './model';

const DAY_MS = 86_400_000;
/** How far back a move or a shift of the weighted centre counts as this week's drift. */
export const DRIFT_DAYS = 7;
/** Share of the way toward a worse neighbour the centre must travel to drift without a move. */
export const DRIFT_SHARE = 1 / 3;
/** Days in one hard district that count as a long stay. */
export const LONG_STAY_DAYS = 14;

export interface Trajectory {
  /** The district of the latest day. */
  district: string;
  /** Consecutive days, the latest included, in that district. */
  dwellDays: number;
  /** The worse neighbour the week is drifting toward, or null. */
  driftToward: string | null;
}

/** Weighted map centre of one day's district weights. */
function centre(weights: ReadonlyMap<string, number>, m: Model): { x: number; y: number } | null {
  let sum = 0;
  let x = 0;
  let y = 0;
  for (const d of m.districts) {
    const w = weights.get(d.id) ?? 0;
    sum += w;
    x += w * d.position.x;
    y += w * d.position.y;
  }
  return sum > 0 ? { x: x / sum, y: y / sum } : null;
}

const worseOf = (id: string, m: Model): string[] => m.districts.find((d) => d.id === id)?.towardWorse ?? [];

/**
 * Where the daily district series is heading: how long the person has stayed in today's
 * district, and whether the week drifts toward a worse neighbour, either by a recorded
 * move along `towardWorse` within `DRIFT_DAYS`, or by the weighted centre travelling more
 * than `DRIFT_SHARE` of the way toward a worse neighbour of the settled district without
 * a move yet. Null without any day.
 */
export function trajectory(history: DistrictHistory, now: number, m: Model = defaultModel): Trajectory | null {
  const { days, moves } = history;
  const last = days.at(-1);
  if (!last) return null;
  let dwellDays = 0;
  for (let i = days.length - 1; i >= 0 && days[i]!.district === last.district; i--) dwellDays++;

  const since = dayStart(now) - DRIFT_DAYS * DAY_MS;
  const move = moves.at(-1);
  let driftToward: string | null = null;
  if (move && move.at >= since) {
    if (worseOf(move.from, m).includes(move.to)) driftToward = move.to;
  } else {
    const from = days.find((d) => d.day >= since) ?? last;
    const then = centre(from.weights, m);
    const nowC = centre(last.weights, m);
    const home = m.districts.find((d) => d.id === last.settled)!.position;
    let best = DRIFT_SHARE;
    for (const w of worseOf(last.settled, m)) {
      const to = m.districts.find((d) => d.id === w)!.position;
      const dx = to.x - home.x;
      const dy = to.y - home.y;
      const share = then && nowC ? ((nowC.x - then.x) * dx + (nowC.y - then.y) * dy) / (dx * dx + dy * dy) : 0;
      if (share > best) {
        best = share;
        driftToward = w;
      }
    }
  }
  return { district: last.district, dwellDays, driftToward };
}
