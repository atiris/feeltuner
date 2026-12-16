import { describe, expect, it } from 'vitest';
import {
  cleanRatings,
  dayAreasOf,
  dayEntryId,
  dayKeyOf,
  dayLines,
  dayRecord,
  dayTime,
  isDayKey,
  shiftDay,
} from './day';
import { cleanBodyLog, isComplete, type Entry } from './entry';

const NOON = new Date(2026, 11, 16, 12).getTime();

describe('day records', () => {
  it('reads local dates and steps across month ends', () => {
    expect(dayKeyOf(NOON)).toBe('2026-12-16');
    expect(shiftDay('2026-03-01', -1)).toBe('2026-02-28');
    expect(shiftDay('2026-12-31', 1)).toBe('2027-01-01');
    expect(isDayKey('2026-02-30')).toBe(false);
    expect(isDayKey('2026-2-3')).toBe(false);
  });

  it('keeps one rating per area, digits 0-9 only, notes cut to 280', () => {
    expect(
      cleanRatings([
        { area: 'work', value: 4, note: ' ok ' },
        { area: 'overall', value: 7 },
        { area: 'overall', value: 1 },
        { area: 'kids', value: 10 },
        { area: 'me', value: 2.5 },
        { area: 'nope', value: 3 },
        { area: 'health', value: 0, note: 'x'.repeat(400) },
      ]),
    ).toEqual([
      { area: 'overall', value: 7 },
      { area: 'work', value: 4, note: 'ok' },
      { area: 'health', value: 0, note: 'x'.repeat(280) },
    ]);
  });

  it('gives a date one id per profile, so a second save replaces the first', () => {
    const a = dayRecord('p', '2026-12-16', [{ area: 'overall', value: 3 }], NOON);
    const b = dayRecord('p', '2026-12-16', [{ area: 'overall', value: 8 }], NOON + 1000);
    expect(a.id).toBe(b.id);
    expect(a.id).toBe(dayEntryId('p', '2026-12-16'));
    expect(dayRecord('q', '2026-12-16', [], NOON).id).not.toBe(a.id);
    expect(a.kind).toBe('day');
    expect(a.feelings).toEqual([]);
  });

  it('places today now and a past day in its evening', () => {
    expect(dayTime('2026-12-16', NOON)).toBe(NOON);
    expect(dayTime('2026-12-15', NOON)).toBe(new Date(2026, 11, 15, 20).getTime());
  });

  it('always rates overall first, then the chosen areas in their order', () => {
    expect(dayAreasOf(undefined)).toEqual(['overall', 'partner', 'kids', 'work', 'around']);
    expect(dayAreasOf(['me', 'work', 'bogus'])).toEqual(['overall', 'work', 'me']);
    expect(dayAreasOf(['sex', 'work'])).toEqual(['overall', 'work']);
    expect(dayAreasOf(['sex', 'work'], true)).toEqual(['overall', 'work', 'sex']);
  });

  it('draws a line per rated area, oldest day first, deleted days left out', () => {
    const lines = dayLines([
      dayRecord('p', '2026-12-16', [{ area: 'overall', value: 6 }, { area: 'work', value: 2 }], NOON),
      dayRecord('p', '2026-12-14', [{ area: 'overall', value: 4 }], NOON),
      { ...dayRecord('p', '2026-12-15', [{ area: 'overall', value: 9 }], NOON), deletedAt: 1 },
    ]);
    expect([...lines.keys()]).toEqual(['overall', 'work']);
    expect(lines.get('overall')).toEqual([
      { day: '2026-12-14', value: 4 },
      { day: '2026-12-16', value: 6 },
    ]);
  });
});

describe('entry kinds', () => {
  const base: Entry = {
    id: 'e',
    profileId: 'p',
    kind: 'mind',
    time: 1,
    feelings: [],
    bodyStates: [],
    body: [],
    tag: '',
    note: '',
    shareLevel: 'private',
  };

  it('asks a feeling only of mind, an overall digit of a day', () => {
    expect(isComplete(base)).toBe(false);
    expect(isComplete({ ...base, feelings: [{ conceptId: 'calm', intensity: 3 }] })).toBe(true);
    expect(isComplete({ ...base, kind: 'body' })).toBe(true);
    expect(isComplete({ ...base, kind: 'day', day: '2026-12-16', ratings: [{ area: 'work', value: 3 }] })).toBe(false);
    expect(isComplete(dayRecord('p', '2026-12-16', [{ area: 'overall', value: 3 }], NOON))).toBe(true);
  });

  it('keeps sleep in half hours up to 14 and the scales 1-5', () => {
    expect(cleanBodyLog({ sleepHours: 7.5, sleepQuality: 4, energy: 2 })).toEqual({ sleepHours: 7.5, sleepQuality: 4, energy: 2 });
    expect(cleanBodyLog({ sleepHours: 7.3, sleepQuality: 0, energy: 6 })).toEqual({});
    expect(cleanBodyLog({ sleepHours: 15 })).toEqual({});
  });
});
