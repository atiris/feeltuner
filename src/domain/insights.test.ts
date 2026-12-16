import { describe, expect, it } from 'vitest';
import type { Entry } from './entry';
import { insights } from './insights';

const NOW = new Date(2026, 5, 20, 12).getTime();
const DAY = 86_400_000;

const entry = (i: number, over: Partial<Entry> = {}): Entry => ({
  id: `e${i}`,
  profileId: 'default',
  time: NOW - i * DAY,
  kind: 'mind',
  feelings: [{ conceptId: 'anger', intensity: 3 }],
  bodyStates: [],
  body: [],
  tag: '',
  note: '',
  shareLevel: 'private',
  ...over,
});

describe('insights', () => {
  it('says nothing with too few entries', () => {
    const few = [0, 1, 2, 3].map((i) => entry(i, { areas: ['work'] }));
    expect(insights(few, NOW)).toEqual([]);
  });

  it('names the area most often unpleasant, with n of m', () => {
    const list = [
      ...[0, 1, 2, 3, 4, 5].map((i) => entry(i, { areas: ['work'] })),
      entry(6, { areas: ['work'], feelings: [{ conceptId: 'joy', intensity: 3 }] }),
    ];
    expect(insights(list, NOW)).toContainEqual({ kind: 'areaHard', area: 'work', n: 6, of: 7 });
  });

  it('ignores entries older than 90 days and deleted ones', () => {
    const old = [0, 1, 2, 3, 4].map((i) => entry(i, { areas: ['work'], time: NOW - (100 + i) * DAY }));
    const gone = [10, 11, 12, 13, 14].map((i) => entry(i, { areas: ['home'], deletedAt: NOW }));
    expect(insights([...old, ...gone], NOW)).toEqual([]);
  });

  it('finds the body place of a family and the helpful step', () => {
    const list = [0, 1, 2, 3, 4].map((i) =>
      entry(i, {
        body: [{ region: 'chest', sensation: 'tight' }],
        helped: { 'anger.body': true },
      }),
    );
    const found = insights(list, NOW);
    expect(found).toContainEqual({ kind: 'body', family: 'obstacle', region: 'chest', sensation: 'tight', n: 5, of: 5 });
    expect(found).toContainEqual({ kind: 'helped', conceptId: 'anger', goal: 'body', n: 5, of: 5 });
  });

  it('names a harder part of the day only when it stands out', () => {
    const evening = [0, 1, 2, 3, 4].map((i) => entry(i, { time: new Date(2026, 5, 19 - i, 21).getTime() }));
    const morning = [5, 6, 7, 8, 9].map((i) =>
      entry(i, { time: new Date(2026, 5, 19 - i, 8).getTime(), feelings: [{ conceptId: 'joy', intensity: 3 }] }),
    );
    const found = insights([...evening, ...morning], NOW);
    expect(found).toContainEqual({ kind: 'daypart', part: 'evening', n: 5, of: 5 });
  });
});
