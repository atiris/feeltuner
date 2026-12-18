import { describe, expect, it } from 'vitest';
import {
  BODY_MARKS_MAX,
  BODY_REGIONS,
  STRENGTH_DEFAULT,
  bodyHeat,
  bodyTop,
  cleanMarks,
  marksMatch,
  newMark,
  withMark,
  withoutMark,
  type BodyRegion,
  type BodySensation,
} from './body';
import type { Entry } from './entry';
import { model } from './model';

const mk = (region: BodyRegion, ...sensations: BodySensation[]) => ({ ...newMark(region), sensations });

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
        { region: 'chest', strength: 9, sensations: ['tight'] },
        { region: 'chest', sensations: ['warm'] },
        { region: 'elbow', sensations: ['tight'] },
        'x',
        { region: 'legs', strength: 'a', sensations: ['heavy', 'itchy', 'heavy'] },
        { region: 'head' },
      ]),
    ).toEqual([
      { ...mk('chest', 'tight'), strength: 5 },
      { ...mk('legs', 'heavy'), strength: STRENGTH_DEFAULT },
      newMark('head'),
    ]);
    expect(newMark('head').strength).toBe(3);
    expect(cleanMarks(BODY_REGIONS.map((region) => ({ region, sensations: ['warm'] })))).toHaveLength(BODY_MARKS_MAX);
  });

  it('keeps several sensations and feelings per mark, one per spot, with known spots only', () => {
    expect(
      cleanMarks([
        { region: 'chest', spot: 'front.chest', strength: 4, sensations: ['tight', 'warm'], conceptIds: ['anxiety', '', 3, 'anxiety'] },
        { region: 'chest', spot: 'front.chest', sensations: ['warm'] },
        { region: 'arms', spot: 'front.left-elbow', conceptIds: ['joy'] },
        { region: 'legs', spot: 'nowhere', sensations: ['heavy'] },
      ]),
    ).toEqual([
      { region: 'chest', spot: 'front.chest', strength: 4, sensations: ['tight', 'warm'], conceptIds: ['anxiety'] },
      { ...newMark('arms', 'front.left-elbow'), conceptIds: ['joy'] },
      mk('legs', 'heavy'),
    ]);
  });

  it('matches triggers and ranks places by sensation marks only', () => {
    const feeling = [{ ...newMark('chest'), conceptIds: ['anxiety'] }];
    expect(marksMatch(feeling, { regions: ['chest'] })).toBe(false);
    const top = bodyTop([entry(100, 'anxiety', [...feeling, mk('legs', 'heavy')])], 0, 1000, model);
    expect(top).toEqual([{ region: 'legs', sensation: 'heavy', count: 1 }]);
  });

  it('sets, replaces and removes the mark of a region', () => {
    const one = withMark([], 'chest', 'tight');
    const two = withMark(one, 'stomach', 'butterflies');
    expect(withMark(two, 'chest', 'warm')).toEqual([
      mk('stomach', 'butterflies'),
      mk('chest', 'warm'),
    ]);
    expect(withoutMark(two, 'chest')).toEqual([mk('stomach', 'butterflies')]);
  });

  it('matches a trigger by region and, when given, by sensation', () => {
    const marks = [mk('chest', 'tight')];
    expect(marksMatch(marks, { regions: ['chest', 'heart'] })).toBe(true);
    expect(marksMatch(marks, { regions: ['chest'], sensations: ['warm'] })).toBe(false);
    expect(marksMatch(marks, { regions: ['legs'] })).toBe(false);
  });

  it('counts where feelings live per family in a period', () => {
    const heat = bodyHeat(
      [
        entry(100, 'anxiety', [mk('chest', 'tight')]),
        entry(200, 'fear', [mk('chest', 'cold'), mk('legs', 'trembling')]),
        entry(300, 'sadness', [mk('chest', 'heavy')]),
        entry(400, 'anxiety', [mk('chest', 'tight')], 401),
        entry(900, 'anxiety', [mk('chest', 'tight')]),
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
      entry(1, 'anxiety', [mk('chest', 'tight')]),
      entry(2, 'anxiety', [mk('chest', 'tight'), mk('legs', 'cold')]),
      entry(3, 'anxiety', [mk('chest', 'heavy')]),
      entry(4, 'sadness', [mk('legs', 'cold')]),
    ];
    expect(bodyTop(list, 0, 10, model)).toEqual([
      { region: 'chest', sensation: 'tight', count: 3 },
      { region: 'legs', sensation: 'cold', count: 2 },
    ]);
    expect(bodyTop(list, 0, 10, model, 'loss')).toEqual([{ region: 'legs', sensation: 'cold', count: 1 }]);
  });
});
