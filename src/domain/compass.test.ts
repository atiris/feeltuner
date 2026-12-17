import { describe, expect, it } from 'vitest';
import {
  cleanEnv,
  cleanScores,
  cleanValues,
  compassDue,
  compassLine,
  compassRecord,
  compassSignals,
  parseCompass,
  recentEnv,
  toggleEnv,
  toggleValue,
  type CompassRecord,
  valuesMissing,
} from './compass';

// 2026-12-20 is a Sunday.
const SUNDAY = new Date(2026, 11, 20, 10).getTime();
const at = (day: number, hour = 12): number => new Date(2026, 11, day, hour).getTime();
const rec = (id: string, time: number, scores: [string, number][], note = ''): CompassRecord =>
  compassRecord(id, 'p', scores.map(([value, score]) => ({ value: value as never, score })), note, time)!;

describe('compass records', () => {
  it('keeps only valid scores, one per value', () => {
    expect(
      cleanScores([
        { value: 'family', score: 7 },
        { value: 'family', score: 2 },
        { value: 'nope', score: 3 },
        { value: 'calm', score: 10 },
        { value: 'fun', score: 2.5 },
        { value: 'love', score: 0 },
      ]),
    ).toEqual([
      { value: 'family', score: 7 },
      { value: 'love', score: 0 },
    ]);
  });

  it('counts the values still missing before the compass is offered', () => {
    expect(valuesMissing([])).toBe(3);
    expect(valuesMissing(['family', 'love', 'bogus'])).toBe(1);
    expect(valuesMissing(['family', 'love', 'fun'])).toBe(0);
  });

  it('refuses an empty record and cuts the note to 280', () => {
    expect(compassRecord('a', 'p', [], 'x', SUNDAY)).toBeNull();
    const r = rec('a', SUNDAY, [['family', 5]], ` ${'x'.repeat(400)} `);
    expect(r.note).toHaveLength(280);
    expect(r.day).toBe('2026-12-20');
  });

  it('round-trips through parse and drops what is not valid', () => {
    const r = rec('a', SUNDAY, [['family', 5], ['calm', 2]], 'ok');
    expect(parseCompass(JSON.parse(JSON.stringify(r)))).toEqual(r);
    expect(parseCompass({ ...r, day: '2026-13-40' })).toBeNull();
    expect(parseCompass({ ...r, scores: [] })).toBeNull();
    expect(parseCompass(null)).toBeNull();
  });

  it('chooses 3 to 5 distinct values', () => {
    expect(cleanValues(['family', 'family', 'x', 'calm', 'fun', 'love', 'nature', 'faith'])).toEqual(['family', 'calm', 'fun', 'love', 'nature']);
    const five = ['family', 'calm', 'fun', 'love', 'nature'] as const;
    expect(toggleValue(five, 'faith')).toEqual(five);
    expect(toggleValue(five, 'fun')).toEqual(['family', 'calm', 'love', 'nature']);
  });
});

describe('weekly due rule', () => {
  it('is due on the chosen weekday (Sunday by default) when nothing was recorded in the last 7 days', () => {
    expect(compassDue([], undefined, SUNDAY)).toBe(true);
    expect(compassDue([], 0, SUNDAY)).toBe(true);
    expect(compassDue([], 3, SUNDAY)).toBe(false);
    expect(compassDue([], 0, at(19))).toBe(false);
  });

  it('is gone after a record that day or a record of the last 6 days, but not after one a week old', () => {
    expect(compassDue([rec('a', at(20, 8), [['calm', 4]])], 0, SUNDAY)).toBe(false);
    expect(compassDue([rec('a', at(16), [['calm', 4]])], 0, SUNDAY)).toBe(false);
    expect(compassDue([rec('a', at(13), [['calm', 4]])], 0, SUNDAY)).toBe(true);
  });
});

describe('advice signals', () => {
  it('takes the lowest value of the latest record and sets valueLow at 3 or below', () => {
    const old = rec('a', at(10), [['family', 1], ['calm', 8]]);
    const last = rec('b', at(17), [['family', 6], ['calm', 3], ['fun', 3]]);
    expect(compassSignals([old, last])).toEqual({ lowestValue: { value: 'calm', score: 3 }, valueLow: 'calm' });
    const fine = rec('c', at(18), [['family', 6], ['calm', 4]]);
    expect(compassSignals([old, last, fine])).toEqual({ lowestValue: { value: 'calm', score: 4 } });
    expect(compassSignals([])).toEqual({});
  });

  it('counts the latest record of a day only', () => {
    const morning = rec('a', at(17, 8), [['calm', 1]]);
    const evening = rec('b', at(17, 20), [['calm', 8]]);
    expect(compassSignals([morning, evening])).toEqual({ lowestValue: { value: 'calm', score: 8 } });
  });

  it('reads the chips of the last 3 days, none when nothing was recorded', () => {
    const day = (d: number, env?: never[]) => ({ kind: 'day' as const, day: `2026-12-${d}`, ...(env ? { env } : {}) });
    expect(recentEnv([day(20)], SUNDAY)).toBeUndefined();
    const older = { ...day(10), env: ['outside' as const] };
    expect(recentEnv([older], SUNDAY)).toBeUndefined();
    const some = [{ ...day(19), env: ['screens' as const, 'daylight' as const] }, { ...day(18), env: ['daylight' as const] }];
    expect(recentEnv(some, SUNDAY)).toEqual(['daylight', 'screens']);
  });
});

describe('environment chips and the line over weeks', () => {
  it('cleans, orders and toggles chips', () => {
    expect(cleanEnv(['screens', 'outside', 'x', 'outside'])).toEqual(['outside', 'screens']);
    expect(toggleEnv(['outside'], 'nature')).toEqual(['outside', 'nature']);
    expect(toggleEnv(['outside', 'nature'], 'outside')).toEqual(['nature']);
  });

  it('averages the latest daily scores per week, oldest first', () => {
    const records = [
      rec('a', at(7), [['calm', 4]]),
      rec('b', at(9), [['calm', 6]]),
      rec('c', at(9, 20), [['calm', 8]]),
      rec('d', at(16), [['calm', 2]]),
      rec('e', at(16, 9), [['fun', 9]]),
    ];
    expect(compassLine(records, 'calm')).toEqual([
      { week: '2026-12-07', mean: 6 },
      { week: '2026-12-14', mean: 2 },
    ]);
    expect(compassLine(records, 'love')).toEqual([]);
  });
});
