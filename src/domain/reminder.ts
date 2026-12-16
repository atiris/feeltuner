import { dayKey } from './journal';

/** The default time of the gentle reminder, local clock. */
export const REMINDER_DEFAULT = '20:00';

/** Minutes after midnight of an "HH:MM" time, or null when it is not one. */
export function minutesOf(time: string): number | null {
  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(time);
  return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}

const minutesNow = (now: number): number => {
  const d = new Date(now);
  return d.getHours() * 60 + d.getMinutes();
};

/**
 * The reminder is due once a local day, from its time on, and only on a day without
 * a log: it invites, it never counts what was missed.
 */
export function reminderDue(time: string, now: number, lastShown: string | undefined, loggedToday: boolean): boolean {
  const at = minutesOf(time);
  return at !== null && !loggedToday && lastShown !== dayKey(now) && minutesNow(now) >= at;
}

/** Milliseconds from `now` to the next time the clock shows `time` (always ahead, at most a day). */
export function msUntil(time: string, now: number): number {
  const at = minutesOf(time) ?? 0;
  const next = new Date(now);
  next.setHours(Math.floor(at / 60), at % 60, 0, 0);
  if (next.getTime() <= now) next.setDate(next.getDate() + 1);
  return next.getTime() - now;
}
