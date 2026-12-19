import { cleanNote } from './entry';
import { isDayKey, shiftDay } from './day';

export const FLOWS = ['light', 'medium', 'heavy'] as const;
export type Flow = (typeof FLOWS)[number];

export const CYCLE_SYMPTOMS = ['cramps', 'headache', 'tired', 'mood'] as const;
export type CycleSymptom = (typeof CYCLE_SYMPTOMS)[number];

/** An ovulation sign the person noticed: a positive LH test or a rise of the morning temperature. */
export const OVULATION_SIGNS = ['test', 'temperature'] as const;
export type OvulationSign = (typeof OVULATION_SIGNS)[number];

/** One logged day of the cycle; lives only in the private store, one per calendar day. */
export interface CycleDay {
  /** Local calendar date `YYYY-MM-DD`. */
  day: string;
  period: boolean;
  /** Only on a period day. */
  flow?: Flow;
  symptoms: CycleSymptom[];
  ovulation?: OvulationSign;
  note?: string;
}

const one = <T extends string>(all: readonly T[], v: unknown): T | undefined => all.find((a) => a === v);

/** A clean day: unknown values dropped, a flow only on a period day, the note trimmed and cut. */
export function cycleDay(day: string, log: { period?: unknown; flow?: unknown; symptoms?: unknown; ovulation?: unknown; note?: unknown }): CycleDay | null {
  if (!isDayKey(day)) return null;
  const period = log.period === true;
  const flow = period ? one(FLOWS, log.flow) : undefined;
  const symptoms = CYCLE_SYMPTOMS.filter((s) => Array.isArray(log.symptoms) && log.symptoms.includes(s));
  const ovulation = one(OVULATION_SIGNS, log.ovulation);
  const note = cleanNote(log.note);
  return { day, period, ...(flow ? { flow } : {}), symptoms, ...(ovulation ? { ovulation } : {}), ...(note ? { note } : {}) };
}

/** A day is worth keeping once it holds anything. */
export const cycleDayLogged = (d: CycleDay): boolean => d.period || d.symptoms.length > 0 || d.ovulation !== undefined || d.note !== undefined;

/** Rebuilds a day from decrypted JSON, ignoring anything unknown. */
export function parseCycleDay(raw: unknown): CycleDay | null {
  if (typeof raw !== 'object' || raw === null) return null;
  const r = raw as Record<string, unknown>;
  return typeof r.day === 'string' ? cycleDay(r.day, r) : null;
}

/** Days apart of two local dates; both must be valid. */
export const daysBetween = (from: string, to: string): number => {
  const at = (k: string): number => {
    const [y = 0, m = 1, d = 1] = k.split('-').map(Number);
    return Date.UTC(y, m - 1, d) / 86_400_000;
  };
  return Math.round(at(to) - at(from));
};

/** A period day this many days or more after the previous one starts a new cycle. */
const NEW_CYCLE_AFTER = 4;
/** Cycles used for the average, the newest ones. */
const CYCLES_USED = 6;
const CYCLES_NEEDED = 2;
/** Ovulation comes about this many days before the next period. */
const LUTEAL_DAYS = 14;
const FERTILE_DAYS = 6;
const SPREAD_QUIET = 3;
const DEFAULT_PERIOD_DAYS = 5;

/** Doctor line limits (ACOG, `competitors.md` round 6). */
export const SHORT_CYCLE = 21;
export const LONG_CYCLE = 45;
export const GAP_DAYS = 90;
export const LONG_PERIOD = 7;

export interface CycleRun {
  /** First period day of the cycle. */
  start: string;
  /** Last period day before the gap. */
  end: string;
}

/** The periods in time order: runs of period days, a new one after a gap of three days without. */
export function periodRuns(days: readonly CycleDay[]): CycleRun[] {
  const keys = [...new Set(days.filter((d) => d.period).map((d) => d.day))].sort();
  const runs: CycleRun[] = [];
  for (const k of keys) {
    const last = runs[runs.length - 1];
    if (last && daysBetween(last.end, k) < NEW_CYCLE_AFTER) last.end = k;
    else runs.push({ start: k, end: k });
  }
  return runs;
}

/** Lengths of the complete cycles: days from one start to the next. */
export const cycleLengths = (runs: readonly CycleRun[]): number[] => runs.slice(1).map((r, i) => daysBetween(runs[i]!.start, r.start));

export interface CycleEstimate {
  /** Average of the last cycles, whole days. */
  average: number;
  /** Longest minus shortest of the cycles used. */
  spread: number;
  /** Estimated first day of the next period. */
  nextStart: string;
  /** Estimated length of that period, days. */
  periodDays: number;
  /** Estimated ovulation day. */
  ovulation: string;
  fertileFrom: string;
  fertileTo: string;
}

const mean = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length;

/**
 * An estimate from the last cycles, or null with fewer than two complete ones. Cycles over the
 * gap limit are a pause, not a length. The fertile window is six days ending on the estimated
 * ovulation day (average minus 14) and grows by half the spread when cycles vary by more than three days.
 */
export function estimateCycle(days: readonly CycleDay[]): CycleEstimate | null {
  const runs = periodRuns(days);
  const used = cycleLengths(runs).filter((n) => n <= GAP_DAYS).slice(-CYCLES_USED);
  if (used.length < CYCLES_NEEDED) return null;
  const average = Math.round(mean(used));
  const spread = Math.max(...used) - Math.min(...used);
  const nextStart = shiftDay(runs[runs.length - 1]!.start, average);
  const ovulation = shiftDay(nextStart, -LUTEAL_DAYS);
  const widen = spread > SPREAD_QUIET ? Math.ceil(spread / 2) : 0;
  const lengths = runs.slice(-CYCLES_USED).map((r) => daysBetween(r.start, r.end) + 1);
  return {
    average,
    spread,
    nextStart,
    periodDays: Math.round(mean(lengths)) || DEFAULT_PERIOD_DAYS,
    ovulation,
    fertileFrom: shiftDay(ovulation, -(FERTILE_DAYS - 1) - widen),
    fertileTo: shiftDay(ovulation, widen),
  };
}

/** The day of the cycle (1 on the first period day), or null before any period was logged. */
export function cycleDayNumber(runs: readonly CycleRun[], day: string): number | null {
  const run = [...runs].reverse().find((r) => r.start <= day);
  return run ? daysBetween(run.start, day) + 1 : null;
}

export type DayPhase = 'period' | 'predicted' | 'fertile';

/** What the month view paints a date as: a logged period day, the predicted period or the fertile window. */
export function dayPhase(day: string, logged: ReadonlySet<string>, est: CycleEstimate | null): DayPhase | null {
  if (logged.has(day)) return 'period';
  if (!est) return null;
  const into = daysBetween(est.nextStart, day);
  if (into >= 0 && into < est.periodDays) return 'predicted';
  return day >= est.fertileFrom && day <= est.fertileTo ? 'fertile' : null;
}

export type DoctorReason = 'short' | 'long' | 'gap' | 'longPeriod';

/** Why the quiet doctor line shows; empty while the log is within the usual limits. `today` is a local date. */
export function doctorReasons(days: readonly CycleDay[], today: string): DoctorReason[] {
  const runs = periodRuns(days);
  const out = new Set<DoctorReason>();
  for (const n of cycleLengths(runs)) {
    if (n > GAP_DAYS) out.add('gap');
    else if (n < SHORT_CYCLE) out.add('short');
    else if (n > LONG_CYCLE) out.add('long');
  }
  const last = runs[runs.length - 1];
  if (last && daysBetween(last.start, today) > GAP_DAYS) out.add('gap');
  if (runs.some((r) => daysBetween(r.start, r.end) + 1 > LONG_PERIOD)) out.add('longPeriod');
  return [...out];
}
