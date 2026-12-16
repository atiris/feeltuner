export const RATING_MIN = 1;
export const RATING_MAX = 5;

/** What happened, optional: nothing special, closeness or touch, sex. */
export const INTIMATE_ACTIVITIES = ['none', 'touch', 'sex'] as const;
export type IntimateActivity = (typeof INTIMATE_ACTIVITIES)[number];

/** One private intimate moment, all optional; lives only in the private store, never as a plain entry. */
export interface IntimateEntry {
  id: string;
  /** Epoch milliseconds. */
  time: number;
  desire?: number;
  activity?: IntimateActivity;
  satisfaction?: number;
}

export const clampRating = (v: number): number => Math.min(RATING_MAX, Math.max(RATING_MIN, Math.round(v)));

const given = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** A clean entry: only what was given and valid; a rating of 0 means not given. */
export function intimateEntry(id: string, time: number, log: { desire?: unknown; activity?: unknown; satisfaction?: unknown }): IntimateEntry {
  const activity = INTIMATE_ACTIVITIES.find((a) => a === log.activity);
  return {
    id,
    time,
    ...(given(log.desire) ? { desire: clampRating(log.desire) } : {}),
    ...(activity ? { activity } : {}),
    ...(given(log.satisfaction) ? { satisfaction: clampRating(log.satisfaction) } : {}),
  };
}

/** What the composer holds of an intimate record; a rating of 0 and no activity are not given. */
export interface IntimateLog {
  desire: number;
  activity: IntimateActivity | null;
  satisfaction: number;
}

export const emptyIntimateLog = (): IntimateLog => ({ desire: 0, activity: null, satisfaction: 0 });

export const intimateLogReady = (log: IntimateLog): boolean => log.desire > 0 || log.satisfaction > 0 || log.activity !== null;

/** An intimate record is worth saving once it holds anything. */
export const intimateLogged = (e: IntimateEntry): boolean => e.desire !== undefined || e.activity !== undefined || e.satisfaction !== undefined;

/** Rebuilds an entry from decrypted JSON, ignoring anything unknown. */
export function parseIntimate(raw: unknown): IntimateEntry | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.time !== 'number' || !Number.isFinite(r.time)) return null;
  return intimateEntry(r.id, r.time, r);
}
