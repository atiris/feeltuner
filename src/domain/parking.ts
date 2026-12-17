import { dayKeyOf, shiftDay, type DayPoint } from './day';
import { cutText } from './entry';

/** The longest parked thought. */
export const PARK_MAX = 280;

export const PARK_STATES = ['parked', 'done', 'let_go'] as const;
export type ParkState = (typeof PARK_STATES)[number];

/**
 * One thought written down to get it out of the head. It lives in the private store (sealed
 * with the profile key when the profile has a PIN) and never reaches a snapshot, a share,
 * a kid or guest view or any model input; only the count of open ones may.
 */
export interface ParkedThought {
  id: string;
  profileId: string;
  text: string;
  /** Epoch milliseconds. */
  created: number;
  /** Epoch milliseconds the person wants to come back to it. */
  returnAt?: number;
  state: ParkState;
  /** Epoch milliseconds it was marked done or let go. */
  closed?: number;
}

/** A new open thought; null when the text is empty. */
export function parkedThought(id: string, profileId: string, text: string, created: number): ParkedThought | null {
  const clean = cutText(text.trim(), PARK_MAX);
  return clean ? { id, profileId, text: clean, created, state: 'parked' } : null;
}

const isTime = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Rebuilds a thought from decrypted JSON, ignoring anything unknown. */
export function parseParked(raw: unknown): ParkedThought | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.id !== 'string' || typeof r.profileId !== 'string' || typeof r.text !== 'string' || !isTime(r.created)) return null;
  const state = PARK_STATES.find((s) => s === r.state);
  if (!state) return null;
  return {
    id: r.id,
    profileId: r.profileId,
    text: cutText(r.text, PARK_MAX),
    created: r.created,
    ...(isTime(r.returnAt) ? { returnAt: r.returnAt } : {}),
    state,
    ...(isTime(r.closed) ? { closed: r.closed } : {}),
  };
}

/** The thought with a time to come back to it; null clears it. */
export function withReturn(p: ParkedThought, returnAt: number | null): ParkedThought {
  const { returnAt: _old, ...rest } = p;
  return returnAt === null ? rest : { ...rest, returnAt };
}

/** The thought closed: done keeps its text, letting go drops it for good. */
export function closeThought(p: ParkedThought, state: Exclude<ParkState, 'parked'>, now: number): ParkedThought {
  const { returnAt: _old, ...rest } = p;
  return { ...rest, text: state === 'let_go' ? '' : p.text, state, closed: now };
}

export const isOpen = (p: ParkedThought): boolean => p.state === 'parked';

/** Open thoughts, newest first. */
export const openThoughts = (list: readonly ParkedThought[]): ParkedThought[] =>
  list.filter(isOpen).sort((a, b) => b.created - a.created);

/** Open thoughts whose time to come back has come, the earliest first. */
export const dueThoughts = (list: readonly ParkedThought[], now: number): ParkedThought[] =>
  list.filter((p) => isOpen(p) && p.returnAt !== undefined && p.returnAt <= now).sort((a, b) => a.returnAt! - b.returnAt!);

const HOUR = 3_600_000;

/** The choices of "come back to it": this evening (19:00, or in an hour when that has passed), tomorrow at 9:00. */
export function returnChoices(now: number): { evening: number; tomorrow: number } {
  const evening = new Date(now);
  evening.setHours(19, 0, 0, 0);
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(9, 0, 0, 0);
  return { evening: evening.getTime() > now ? evening.getTime() : now + HOUR, tomorrow: tomorrow.getTime() };
}

/** What the advice rules know of mental load: day ratings of the last 7 days and how many thoughts are open, never a text. */
export interface LoadSignal {
  calm: readonly DayPoint[];
  focus: readonly DayPoint[];
  parked: number;
}

const CALM_LOW = 3;
const LOW_DAYS_NEEDED = 2;
const OPEN_MANY = 7;

/** Whether the load is high: calm or focus of 3 or less on 2 of the last 3 days, or 7 or more open thoughts. */
export function loadHigh(signal: LoadSignal, now: number): boolean {
  if (signal.parked >= OPEN_MANY) return true;
  const today = dayKeyOf(now);
  const last3 = [today, shiftDay(today, -1), shiftDay(today, -2)];
  const lowDays = (points: readonly DayPoint[]): number => points.filter((p) => last3.includes(p.day) && p.value <= CALM_LOW).length;
  return lowDays(signal.calm) >= LOW_DAYS_NEEDED || lowDays(signal.focus) >= LOW_DAYS_NEEDED;
}

/** The last 7 days' digits of one area from the day records. */
export function loadPoints(
  days: readonly { day?: string; ratings?: readonly { area: string; value: number }[]; deletedAt?: number }[],
  area: string,
  now: number,
): DayPoint[] {
  const to = dayKeyOf(now);
  const from = shiftDay(to, -6);
  return days.flatMap((d) => {
    const r = d.ratings?.find((x) => x.area === area);
    return d.deletedAt === undefined && d.day && d.day >= from && d.day <= to && r ? [{ day: d.day, value: r.value }] : [];
  });
}
