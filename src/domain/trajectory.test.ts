import { describe, expect, it } from 'vitest';
import { districtHistory } from './districts';
import type { Entry } from './entry';
import { trajectory } from './trajectory';

const day = (n: number, hour = 12) => new Date(2026, 2, 1 + n, hour).getTime();

const entry = (n: number, feelings: [string, number][]): Entry => ({
  id: `e${n}-${feelings[0]![0]}`,
  profileId: 'default',
  time: day(n),
  kind: 'mind',
  feelings: feelings.map(([conceptId, intensity]) => ({ conceptId, intensity })),
  bodyStates: [],
  body: [],
  tag: '',
  note: '',
  shareLevel: 'private',
});

/** One entry a day from `from` to `to` (inclusive) with the same feelings. */
const daily = (from: number, to: number, feelings: [string, number][]): Entry[] =>
  Array.from({ length: to - from + 1 }, (_, i) => entry(from + i, feelings));

const of = (entries: Entry[], now: number) => trajectory(districtHistory(entries, now), now);

describe('trajectory', () => {
  it('is null without a day', () => {
    expect(of([], day(3))).toBeNull();
  });

  it('counts the days in the current district', () => {
    const t = of(daily(0, 15, [['sadness', 3]]), day(15, 20));
    expect(t).toEqual({ district: 'lowlands', dwellDays: 16, driftToward: null });
  });

  it('drifts toward a worse neighbour after a recorded move this week', () => {
    const es = [...daily(0, 9, [['calm', 3]]), ...daily(10, 13, [['ambivalence', 5]])];
    const t = of(es, day(13, 20));
    expect(t?.district).toBe('crossroads');
    expect(t?.driftToward).toBe('crossroads');
    expect(t?.dwellDays).toBeLessThan(5);
  });

  it('does not drift after a move toward a lighter district', () => {
    const es = [...daily(0, 9, [['sadness', 3]]), ...daily(10, 13, [['calm', 5]])];
    expect(of(es, day(13, 20))?.driftToward).toBeNull();
  });

  it('drifts by the weighted centre before a move is recorded', () => {
    // Harbor all along; mixed feelings pull the centre toward the crossroads without winning a day yet.
    const es = [...daily(0, 13, [['calm', 3]]), ...daily(9, 13, [['ambivalence', 3]])];
    const h = districtHistory(es, day(13, 20));
    expect(h.moves).toEqual([]);
    expect(trajectory(h, day(13, 20))).toMatchObject({ district: 'harbor', driftToward: 'crossroads' });
  });

  it('ignores a small wobble and an old move', () => {
    const wobble = [...daily(0, 13, [['calm', 4]]), entry(12, [['ambivalence', 1]])];
    expect(of(wobble, day(13, 20))?.driftToward).toBeNull();
    const old = [...daily(0, 4, [['calm', 3]]), ...daily(5, 20, [['ambivalence', 4]])];
    expect(of(old, day(20, 20))?.driftToward).toBeNull();
  });

  it('never drifts out of the storm quarter, which has no worse step', () => {
    const es = [...daily(0, 9, [['worry', 3]]), ...daily(7, 13, [['sadness', 2]])];
    expect(of(es, day(13, 20))?.driftToward).toBeNull();
  });
});
