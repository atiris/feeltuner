import { describe, expect, it } from 'vitest';
import { cycleDay, cycleLengths, cycleDayNumber, dayPhase, doctorReasons, estimateCycle, parseCycleDay, periodRuns, type CycleDay } from './cycle';
import { shiftDay } from './day';

const period = (day: string): CycleDay => ({ day, period: true, symptoms: [] });
/** Periods of `len` days starting on each of the given dates. */
const log = (starts: string[], len = 4): CycleDay[] => starts.flatMap((s) => Array.from({ length: len }, (_, i) => period(shiftDay(s, i))));

describe('cycleDay', () => {
  it('keeps only valid values and a flow only on a period day', () => {
    expect(cycleDay('2026-03-01', { period: true, flow: 'heavy', symptoms: ['cramps', 'x'], ovulation: 'nope' })).toEqual({
      day: '2026-03-01',
      period: true,
      flow: 'heavy',
      symptoms: ['cramps'],
    });
    expect(cycleDay('2026-03-01', { period: false, flow: 'heavy' })?.flow).toBeUndefined();
    expect(cycleDay('not a day', { period: true })).toBeNull();
    expect(parseCycleDay({ day: '2026-03-01', period: true, junk: 1 })).toEqual({ day: '2026-03-01', period: true, symptoms: [] });
    expect(parseCycleDay('x')).toBeNull();
  });
});

describe('periodRuns and lengths', () => {
  it('joins period days with a short gap and splits after three days without', () => {
    const days = [period('2026-01-01'), period('2026-01-02'), period('2026-01-04'), period('2026-01-08')];
    expect(periodRuns(days)).toEqual([
      { start: '2026-01-01', end: '2026-01-04' },
      { start: '2026-01-08', end: '2026-01-08' },
    ]);
    expect(cycleLengths(periodRuns(log(['2026-01-01', '2026-01-29', '2026-02-27'])))).toEqual([28, 29]);
  });
});

describe('estimateCycle', () => {
  it('is null with fewer than two complete cycles and with no data', () => {
    expect(estimateCycle([])).toBeNull();
    expect(estimateCycle(log(['2026-01-01', '2026-01-29']))).toBeNull();
  });

  it('predicts the next period and a six-day window ending 14 days before it', () => {
    const est = estimateCycle(log(['2026-01-01', '2026-01-29', '2026-02-26']));
    expect(est).toMatchObject({ average: 28, spread: 0, nextStart: '2026-03-26', periodDays: 4, ovulation: '2026-03-12', fertileFrom: '2026-03-07', fertileTo: '2026-03-12' });
  });

  it('widens the window when cycles vary and ignores a pause over 90 days', () => {
    const est = estimateCycle(log(['2026-01-01', '2026-01-25', '2026-02-27', '2026-03-25']));
    expect(est).toMatchObject({ average: 28, spread: 9 });
    expect(est!.fertileFrom).toBe(shiftDay(est!.ovulation, -10));
    expect(est!.fertileTo).toBe(shiftDay(est!.ovulation, 5));
    expect(estimateCycle(log(['2026-01-01', '2026-06-01', '2026-06-29', '2026-07-27']))?.average).toBe(28);
  });
});

describe('phases and day number', () => {
  const days = log(['2026-01-01', '2026-01-29', '2026-02-26']);
  const est = estimateCycle(days);
  const logged = new Set(days.map((d) => d.day));
  it('paints logged, predicted and fertile days', () => {
    expect(dayPhase('2026-02-27', logged, est)).toBe('period');
    expect(dayPhase('2026-03-27', logged, est)).toBe('predicted');
    expect(dayPhase('2026-03-09', logged, est)).toBe('fertile');
    expect(dayPhase('2026-03-15', logged, est)).toBeNull();
    expect(dayPhase('2026-03-27', logged, null)).toBeNull();
  });
  it('counts the day of the cycle', () => {
    expect(cycleDayNumber(periodRuns(days), '2026-03-01')).toBe(4);
    expect(cycleDayNumber(periodRuns(days), '2025-12-01')).toBeNull();
  });
});

describe('doctorReasons', () => {
  it('stays quiet within the usual limits and names what is outside them', () => {
    expect(doctorReasons(log(['2026-01-01', '2026-01-29', '2026-02-26']), '2026-03-01')).toEqual([]);
    expect(doctorReasons(log(['2026-01-01', '2026-01-15']), '2026-01-20')).toEqual(['short']);
    expect(doctorReasons(log(['2026-01-01', '2026-03-10']), '2026-03-12')).toEqual(['long']);
    expect(doctorReasons(log(['2026-01-01']), '2026-05-01')).toEqual(['gap']);
    expect(doctorReasons(log(['2026-01-01'], 9), '2026-01-20')).toEqual(['longPeriod']);
  });
});
