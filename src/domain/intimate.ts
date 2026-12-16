import { NOTE_MAX } from './entry';

export const RATING_MIN = 1;
export const RATING_MAX = 5;

/** The 1..5 scales of an intimate diary entry, in display order. */
export const INTIMATE_SCALES = [
  'moodBefore',
  'moodAfter',
  'energyBefore',
  'energyAfter',
  'closeness',
  'desire',
  'tiredness',
  'stress',
] as const;
export type IntimateScale = (typeof INTIMATE_SCALES)[number];

/** What happened, optional: nothing special, closeness or touch, sex. */
export const INTIMATE_ACTIVITIES = ['none', 'touch', 'sex'] as const;
export type IntimateActivity = (typeof INTIMATE_ACTIVITIES)[number];

/** One private diary moment; lives only encrypted, never in the plain entry store. */
export interface IntimateEntry extends Record<IntimateScale, number> {
  id: string;
  /** Epoch milliseconds. */
  time: number;
  note: string;
  activity?: IntimateActivity;
}

export const clampRating = (v: number): number => Math.min(RATING_MAX, Math.max(RATING_MIN, Math.round(v)));

export function blankIntimate(id: string, time: number): IntimateEntry {
  const mid = Math.round((RATING_MIN + RATING_MAX) / 2);
  return { id, time, note: '', ...(Object.fromEntries(INTIMATE_SCALES.map((s) => [s, mid])) as Record<IntimateScale, number>) };
}

/** Rebuilds an entry from decrypted JSON, ignoring anything unknown. */
export function parseIntimate(raw: unknown): IntimateEntry | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.time !== 'number') return null;
  const base = blankIntimate(r.id, r.time);
  for (const s of INTIMATE_SCALES) if (typeof r[s] === 'number') base[s] = clampRating(r[s]);
  const activity = INTIMATE_ACTIVITIES.find((a) => a === r.activity);
  if (activity) base.activity = activity;
  if (typeof r.note === 'string') base.note = r.note.slice(0, NOTE_MAX);
  return base;
}
