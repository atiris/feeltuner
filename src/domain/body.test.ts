import { describe, expect, it } from 'vitest';
import { BODY_MARKS_MAX, BODY_REGIONS, bodyHeat, bodyTop, cleanMarks, marksMatch, withMark, withoutMark } from './body';
import type { Entry } from './entry';
import { model } from './model';

const entry = (time: number, conceptId: string, body: Entry['body'], deletedAt?: number): Entry => ({
  id: `e${time}`,
  profileId: 'p',
  time,
  kind: 'mind',
  feelings: [{ conceptId, intensity: 3 }],
  bodyStates: [],
  body,
  tag: '',
  note: '',
  shareLevel: 'private',
  ...(deletedAt ? { deletedAt } : {}),
});

describe('body marks', () => {
  it('keeps valid marks only, one per region, clamped and capped', () => {
    expect(cleanMarks(undefined)).toEqual([]);
    expect(
      cleanMarks([
        { region: 'chest', sensation: 'tight', intensity: 9 },
        { region: 'chest', sensation: 'warm' },
        { region: 'elbow', sensation: 'tight' },
        { region: 'legs', sensation: 'itchy' },
        'x',
        { region: 'legs', sensation: 'heavy', intensity: 'a' },
      ]),
    ).toEqual([
      { region: 'chest', sensation: 'tight', intensity: 5 },
      { region: 'legs', sensation: 'heavy' },
    ]);
    expect(cleanMarks(BODY_REGIONS.map((region) => ({ region, sensation: 'warm' })))).toHaveLength(BODY_MARKS_MAX);
  });

  it('sets, replaces and removes the mark of a region', () => {
    const one = withMark([], 'chest', 'tight');
    const two = withMark(one, 'stomach', 'butterflies');
    expect(withMark(two, 'chest', 'warm')).toEqual([
      { region: 'stomach', sensation: 'butterflies' },
      { region: 'chest', sensation: 'warm' },
    ]);
    expect(withoutMark(two, 'chest')).toEqual([{ region: 'stomach', sensation: 'butterflies' }]);
  });

  it('matches a trigger by region and, when given, by sensation', () => {
    const marks = [{ region: 'chest', sensation: 'tight' }] as const;
    expect(marksMatch(marks, { regions: ['chest', 'heart'] })).toBe(true);
    expect(marksMatch(marks, { regions: ['chest'], sensations: ['warm'] })).toBe(false);
    expect(marksMatch(marks, { regions: ['legs'] })).toBe(false);
  });

  it('counts where feelings live per family in a period', () => {
    const heat = bodyHeat(
      [
        entry(100, 'anxiety', [{ region: 'chest', sensation: 'tight' }]),
        entry(200, 'fear', [{ region: 'chest', sensation: 'cold' }, { region: 'legs', sensation: 'trembling' }]),
        entry(300, 'sadness', [{ region: 'chest', sensation: 'heavy' }]),
        entry(400, 'anxiety', [{ region: 'chest', sensation: 'tight' }], 401),
        entry(900, 'anxiety', [{ region: 'chest', sensation: 'tight' }]),
      ],
      0,
      500,
      model,
    );
    expect(Object.fromEntries(heat.get('threat')!)).toEqual({ chest: 2, legs: 1 });
    expect(Object.fromEntries(heat.get('loss')!)).toEqual({ chest: 1 });
  });
});

describe('bodyTop', () => {
  it('ranks regions with their most frequent sensation', () => {
    const list = [
      entry(1, 'anxiety', [{ region: 'chest', sensation: 'tight' }]),
      entry(2, 'anxiety', [{ region: 'chest', sensation: 'tight' }, { region: 'legs', sensation: 'cold' }]),
      entry(3, 'anxiety', [{ region: 'chest', sensation: 'heavy' }]),
      entry(4, 'sadness', [{ region: 'legs', sensation: 'cold' }]),
    ];
    expect(bodyTop(list, 0, 10, model)).toEqual([
      { region: 'chest', sensation: 'tight', count: 3 },
      { region: 'legs', sensation: 'cold', count: 2 },
    ]);
    expect(bodyTop(list, 0, 10, model, 'loss')).toEqual([{ region: 'legs', sensation: 'cold', count: 1 }]);
  });
});
