import { describe, expect, it } from 'vitest';
import { newMark } from './body';
import type { Entry } from './entry';
import { envPatterns, insights, partnerGive, sourcePatterns, topPlusSources } from './insights';
import type { DayReward } from './rewards';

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

  it('finds the body place of a family', () => {
    const list = [0, 1, 2, 3, 4].map((i) =>
      entry(i, {
        body: [{ ...newMark('chest'), sensations: ['tight'] }],
      }),
    );
    const found = insights(list, NOW);
    expect(found).toContainEqual({ kind: 'body', family: 'obstacle', region: 'chest', sensation: 'tight', n: 5, of: 5 });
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

describe('sourcePatterns', () => {
  const key = (i: number) => `2026-06-${String(20 - i).padStart(2, '0')}`;
  const reward = (i: number, district: string | null): DayReward => ({ key: key(i), tint: [], face: 'calm', district, seed: i });
  const day = (i: number, sources: Entry['sources']): Entry =>
    entry(i, { kind: 'day', day: key(i), feelings: [], sources });
  const harbor = [0, 1, 2, 3, 4, 5].map((i) => reward(i, i < 4 ? 'harbor' : 'storm'));

  it('counts the days a tag went with the leading district', () => {
    const records = [0, 1, 2, 3, 4, 5].map((i) => day(i, [{ tag: 'nature', sign: '+' }]));
    expect(sourcePatterns(records, harbor)).toEqual([{ tag: 'nature', sign: '+', district: 'harbor', n: 4, of: 6 }]);
    expect(topPlusSources(records, harbor)).toEqual([{ tag: 'nature', district: 'harbor' }]);
  });

  it('shows nothing under five days and keeps signs apart', () => {
    const few = [0, 1, 2, 3].map((i) => day(i, [{ tag: 'nature', sign: '+' }]));
    expect(sourcePatterns(few, harbor)).toEqual([]);
    const minus = [0, 1, 2, 3, 4].map((i) => day(i, [{ tag: 'screens', sign: '-' }]));
    expect(sourcePatterns(minus, harbor)[0]).toMatchObject({ tag: 'screens', sign: '-', of: 5 });
    expect(topPlusSources(minus, harbor)).toEqual([]);
  });

  it('uses the entry day for entries and skips days without a district and deleted records', () => {
    const records = [
      ...[0, 1, 2, 3, 4].map((i) => entry(i, { sources: [{ tag: 'sun', sign: '+' }] })),
      entry(5, { sources: [{ tag: 'sun', sign: '+' }], deletedAt: 1 }),
    ];
    const days = harbor.map((d, i) => (i === 4 ? { ...d, district: null } : d));
    expect(sourcePatterns(records, days)).toEqual([]);
  });

  it('counts the days an environment chip went with the leading district, from five days', () => {
    const withEnv = (n: number) =>
      [0, 1, 2, 3, 4, 5].slice(0, n).map((i) => ({ ...day(i, undefined), env: ['outside' as const] }));
    expect(envPatterns(withEnv(6), harbor)).toEqual([{ chip: 'outside', district: 'harbor', n: 4, of: 6 }]);
    expect(envPatterns(withEnv(4), harbor)).toEqual([]);
  });
});

describe('partner give', () => {
  const DAY = 86_400_000;
  const NOW = 100 * DAY;
  const rec = (daysAgo: number, give: string[]) => ({ time: NOW - daysAgo * DAY, give: give as never });
  it('names the give need of at least three records, of the records that name one', () => {
    const records = [rec(1, ['touch', 'words']), rec(2, ['touch']), rec(3, ['touch', 'time']), rec(4, ['words']), rec(5, [])];
    expect(partnerGive(records, NOW)).toEqual({ need: 'touch', n: 3, of: 4 });
  });
  it('stays silent below three records or outside the window', () => {
    expect(partnerGive([rec(1, ['touch']), rec(2, ['touch'])], NOW)).toBeUndefined();
    expect(partnerGive([rec(1, ['touch']), rec(2, ['touch']), rec(95, ['touch'])], NOW)).toBeUndefined();
  });
});
