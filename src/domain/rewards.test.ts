import { describe, expect, it } from 'vitest';
import type { Entry } from './entry';
import { model } from './model';
import { cityLights, earned, rewards, timeHere } from './rewards';

const at = (d: number, h: number, min = 0) => new Date(2026, 5, d, h, min).getTime();
let n = 0;
const entry = (time: number, feelings: [string, number][], extra: Partial<Entry> = {}): Entry => ({
  id: `e${n++}`,
  profileId: 'default',
  time,
  kind: 'mind',
  feelings: feelings.map(([conceptId, intensity]) => ({ conceptId, intensity })),
  bodyStates: [],
  body: [],
  tag: '',
  note: '',
  shareLevel: 'private',
  ...extra,
});
const blend = model.blends[0]!;
const familyOf = (id: string) => model.concepts.find((c) => c.id === id)!.family;

describe('rewards', () => {
  it('gives one reward per logged day, and a gap costs nothing', () => {
    const r = rewards([entry(at(1, 9), [['fear', 2]]), entry(at(2, 9), [['joy', 3]]), entry(at(5, 9), [['calm', 3]])]);
    expect(r.days.map((d) => d.key)).toEqual(['2026-06-01', '2026-06-02', '2026-06-05']);
  });

  it('tints a day by summed intensity and takes the face from the heaviest feeling', () => {
    const r = rewards([entry(at(3, 8), [['fear', 2], ['joy', 1]]), entry(at(3, 20), [['joy', 4]])]);
    expect(r.days).toHaveLength(1);
    expect(r.days[0]!.tint).toEqual([
      { conceptId: 'joy', weight: 5 },
      { conceptId: 'fear', weight: 2 },
    ]);
    expect(r.days[0]!.face).toBe(familyOf('joy'));
    expect(r.days[0]!.district).not.toBeNull();
  });

  it('splits days by the local calendar, not by 24 h from the first log', () => {
    const r = rewards([entry(at(4, 23, 30), [['fear', 3]]), entry(at(5, 0, 30), [['fear', 3]])]);
    expect(r.days.map((d) => d.key)).toEqual(['2026-06-04', '2026-06-05']);
  });

  it('gives every day its own stable seed', () => {
    const a = rewards([entry(at(1, 9), [['fear', 2]]), entry(at(2, 9), [['fear', 2]])]);
    const b = rewards([entry(at(1, 18), [['joy', 5]])]);
    expect(a.days[0]!.seed).not.toBe(a.days[1]!.seed);
    expect(b.days[0]!.seed).toBe(a.days[0]!.seed);
  });

  it('ignores deleted and empty entries', () => {
    const r = rewards([entry(at(1, 9), [['fear', 2]], { deletedAt: at(1, 10) }), entry(at(2, 9), [])]);
    expect(r.days).toEqual([]);
  });

  it('finds each blend once, on the day it was first reached', () => {
    const r = rewards([
      entry(at(3, 9), [[blend.pair[0], 3], [blend.pair[1], 3]], { blendId: blend.id }),
      entry(at(1, 9), [[blend.pair[0], 3], [blend.pair[1], 3]], { blendId: blend.id }),
    ]);
    expect(r.blends).toEqual([{ blendId: blend.id, key: '2026-06-01' }]);
  });

  it('is the same for imported history in any order', () => {
    const list = [entry(at(1, 9), [['fear', 2]]), entry(at(2, 9), [['joy', 3]], { blendId: blend.id }), entry(at(2, 21), [['calm', 1]])];
    expect(rewards([...list].reverse())).toEqual(rewards(list));
  });
});

describe('earned', () => {
  it('reports a new day and a new blend once, and nothing for a second log that day', () => {
    const first = [entry(at(1, 9), [['fear', 2]])];
    const second = [...first, entry(at(2, 9), [['joy', 3]], { blendId: blend.id })];
    const third = [...second, entry(at(2, 12), [['joy', 3]], { blendId: blend.id })];
    const got = earned(rewards(first), rewards(second));
    expect(got.day?.key).toBe('2026-06-02');
    expect(got.blends.map((b) => b.blendId)).toEqual([blend.id]);
    expect(earned(rewards(second), rewards(third))).toEqual({ day: null, blends: [] });
  });
});

describe('city lights and time here', () => {
  const list = [
    entry(at(1, 9), [['fear', 3]], { areas: ['work'] }),
    entry(at(2, 9), [['fear', 3]], { areas: ['work'] }),
    entry(at(3, 9), [['joy', 3]], { areas: ['friends'] }),
  ];

  it('lights one fixed window per logged day, the newest brightest', () => {
    const days = rewards(list).days;
    const lights = cityLights(days, at(3, 12));
    expect(lights.map((l) => l.key)).toEqual(['2026-06-01', '2026-06-02', '2026-06-03']);
    expect(lights[2]!.glow).toBeGreaterThan(lights[0]!.glow);
    expect(cityLights(days, at(3, 18))[0]).toEqual(lights[0]);
    expect(lights.every((l) => Math.hypot(l.dx, l.dy) <= 0.81)).toBe(true);
  });

  it('forgets days older than sixty and days after the moment', () => {
    const days = rewards(list).days;
    expect(cityLights(days, at(3, 12) + 61 * 86_400_000)).toEqual([]);
    expect(cityLights(days, at(2, 12)).map((l) => l.key)).toEqual(['2026-06-01', '2026-06-02']);
  });

  it('sums my time in a district with its last visit and what led there', () => {
    const days = rewards(list).days;
    const id = days[0]!.district!;
    const here = timeHere(list, id, at(4, 12));
    expect(here.days).toBeGreaterThan(0);
    expect(here.last).not.toBeNull();
    expect(here.feelings.length).toBeGreaterThan(0);
    expect(timeHere(list, 'nowhere', at(4, 12))).toEqual({ days: 0, last: null, feelings: [], areas: [] });
  });
});
