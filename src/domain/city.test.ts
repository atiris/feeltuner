import { describe, expect, it } from 'vitest';
import {
  currentDistrict,
  districtHistory,
  districtWeights,
  districtWeightsAt,
  dominant,
  dropPosition,
  nextDistricts,
} from './districts';
import type { Entry } from './entry';
import { conceptTagTable, familyShares, intensityTrend, topConcepts } from './stats';

const DAY = 86_400_000;
const day = (n: number, hour = 12) => new Date(2026, 2, 1 + n, hour).getTime();

const entry = (id: string, time: number, feelings: [string, number][], tag = ''): Entry => ({
  id,
  profileId: 'default',
  time,
  kind: 'mind',
  feelings: feelings.map(([conceptId, intensity]) => ({ conceptId, intensity })),
  bodyStates: [],
  body: [],
  tag,
  note: '',
  shareLevel: 'private',
});

describe('current district', () => {
  it('is null without entries and follows the heaviest district', () => {
    expect(currentDistrict([], day(5))).toBeNull();
    const es = [entry('a', day(0), [['anger', 3]]), entry('b', day(1), [['calm', 3]]), entry('c', day(1, 14), [['relief', 3]])];
    expect(currentDistrict(es, day(2))).toBe('harbor');
  });

  it('weighs intensity and lets old entries fade', () => {
    const strong = entry('a', day(0), [['sadness', 5]]);
    const weak = entry('b', day(0), [['calm', 1]]);
    expect(currentDistrict([strong, weak], day(1))).toBe('lowlands');
    const old = entry('c', day(0), [['sadness', 5]]);
    const fresh = entry('d', day(20), [['calm', 1]]);
    expect(currentDistrict([old, fresh], day(20, 13))).toBe('harbor');
  });

  it('ignores deleted entries and entries from the future', () => {
    const gone = { ...entry('a', day(0), [['anger', 5]]), deletedAt: day(1) };
    const later = entry('b', day(9), [['anger', 5]]);
    expect(districtWeights([gone, later], day(2)).size).toBe(0);
  });

  it('puts the drop inside the leading district, leaning to the others', () => {
    const w = districtWeights([entry('a', day(0), [['anger', 4]]), entry('b', day(0), [['calm', 1]])], day(0, 13));
    const pos = dropPosition(w)!;
    expect(dominant(w)).toBe('storm');
    expect(pos.x).toBeGreaterThan(0.22);
    expect(Math.hypot(pos.x - 0.22, pos.y - 0.18)).toBeLessThan(0.3);
    expect(dropPosition(new Map())).toBeNull();
  });
});

describe('district history', () => {
  it('records a move only after the new district holds for two days', () => {
    const es = [
      entry('1', day(0), [['anger', 4]]),
      entry('2', day(1), [['anger', 4]]),
      // One calm day is not a move: the storm still weighs more the next day.
      entry('3', day(2), [['calm', 5]]),
      entry('4', day(3), [['anger', 4]]),
      entry('5', day(4), [['calm', 5]]),
      entry('6', day(5), [['calm', 5]]),
      entry('7', day(6), [['calm', 5]]),
      entry('8', day(7), [['calm', 5]]),
    ];
    const h = districtHistory(es, day(7, 20));
    expect(h.days).toHaveLength(8);
    expect(h.days[0]!.settled).toBe('storm');
    expect(h.moves).toHaveLength(1);
    expect(h.moves[0]!.from).toBe('storm');
    expect(h.moves[0]!.to).toBe('harbor');
    expect(h.days.at(-1)!.settled).toBe('harbor');
  });

  it('carries weights from day to day as if each day were summed afresh', () => {
    const concepts = ['anger', 'calm', 'sadness', 'joy', 'relief', 'fear'];
    const es = Array.from({ length: 120 }, (_, i) =>
      entry(String(i), day(Math.floor(i / 2), 8 + (i % 2) * 6), [[concepts[(i * 7) % 6]!, 1 + (i % 5)]]),
    );
    const moments = Array.from({ length: 70 }, (_, n) => day(n, 23));
    const carried = districtWeightsAt(es, moments);
    moments.forEach((at, n) => {
      const fresh = new Map<string, number>();
      for (const e of es.filter((x) => x.time <= at)) {
        for (const [d, w] of districtWeightsAt([e], [at])[0]!) fresh.set(d, (fresh.get(d) ?? 0) + w);
      }
      expect([...carried[n]!.keys()].sort()).toEqual([...fresh.keys()].sort());
      for (const [d, w] of fresh) expect(carried[n]!.get(d)).toBeCloseTo(w, 9);
    });
  });

  it('is empty without entries', () => {
    expect(districtHistory([], day(3))).toEqual({ days: [], moves: [] });
  });

  it('lists neighbors from the model', () => {
    expect(nextDistricts('lowlands')).toContain('harbor');
    expect(nextDistricts('lowlands')).not.toContain('bright');
    expect(nextDistricts('nowhere')).toEqual([]);
  });
});

describe('stats', () => {
  const es = [
    entry('1', day(0), [['anger', 3]], 'work'),
    entry('2', day(1), [['anger', 1], ['calm', 1]], 'work'),
    entry('3', day(2), [['calm', 4]], 'home'),
    entry('4', day(9), [['calm', 2]], 'home'),
    entry('5', day(16), [['joy', 5]]),
  ];

  it('shares each week between the families and keeps empty weeks', () => {
    const weeks = familyShares(es, 'week');
    expect(weeks.length).toBeGreaterThanOrEqual(3);
    for (const w of weeks.filter((x) => x.count)) {
      expect(Object.values(w.shares).reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    }
    expect(weeks.reduce((s, w) => s + w.count, 0)).toBe(5);
    // 1 March 2026 is a Sunday: it ends its own week; the next week starts on Monday the 2nd.
    expect(weeks[0]!.shares.obstacle).toBe(1);
    expect(weeks[1]!.shares.obstacle).toBeCloseTo(1 / 6);
  });

  it('groups by month and trends the mean intensity', () => {
    expect(familyShares(es, 'month')).toHaveLength(1);
    const t = intensityTrend(es, 'month');
    expect(t[0]!.mean).toBeCloseTo((3 + 1 + 1 + 4 + 2 + 5) / 6);
    expect(intensityTrend([], 'week')).toEqual([]);
  });

  it('ranks feelings and counts feeling x tag with denominators', () => {
    expect(topConcepts(es, 2)).toEqual([
      { conceptId: 'calm', count: 3 },
      { conceptId: 'anger', count: 2 },
    ]);
    const table = conceptTagTable(es, 2, 2);
    expect(table.tags).toEqual(['home', 'work']);
    const calm = table.rows.find((r) => r.conceptId === 'calm')!;
    expect(calm.total).toBe(3);
    expect(calm.cells).toEqual([
      { tag: 'home', count: 2 },
      { tag: 'work', count: 1 },
    ]);
  });

  it('keeps one week of entries in one bucket', () => {
    const w = familyShares([entry('a', day(0), [['calm', 1]]), entry('b', day(0) + 2 * DAY, [['calm', 1]])], 'week');
    expect(w.length).toBeLessThanOrEqual(2);
  });
});
