import { describe, expect, it } from 'vitest';
import type { Entry } from './entry';
import type { ShareLevel } from './share';
import { buildSnapshot, closeAdvice, readSnapshot } from './snapshot';

const NOW = 1_800_000_000_000;
const H = 3_600_000;

const entry = (id: string, level: ShareLevel, ago: number, more: Partial<Entry> = {}): Entry => ({
  id,
  profileId: 'p',
  time: NOW - ago,
  feelings: [{ conceptId: 'worry', intensity: 3 }],
  bodyStates: ['tense'],
  body: [],
  tag: 'work',
  note: `note ${id}`,
  shareLevel: level,
  ...more,
});

describe('snapshot', () => {
  it('carries only what the share levels allow', () => {
    const s = buildSnapshot(
      [
        entry('private', 'private', H, { feelings: [{ conceptId: 'anger', intensity: 5 }] }),
        entry('district', 'district', 2 * H),
        entry('feeling', 'feeling', 3 * H, { talk: true, needs: ['space'] }),
        entry('full', 'full', 4 * H, { talk: true, feelings: [{ conceptId: 'calm', intensity: 2 }] }),
        entry('gone', 'full', 5 * H, { deletedAt: NOW }),
        entry('old', 'full', 9 * 24 * H),
      ],
      { needs: ['touch'], time: NOW },
      NOW,
    );
    expect(s.entries).toEqual([
      { time: NOW - 3 * H, feelings: [{ conceptId: 'worry', intensity: 3 }], needs: ['space'] },
      { time: NOW - 4 * H, feelings: [{ conceptId: 'calm', intensity: 2 }], note: 'note full', talk: true },
    ]);
    expect(s.needs).toEqual(['touch']);
    expect(s.district).not.toBeNull();
    const text = JSON.stringify(s);
    for (const hidden of ['anger', 'tense', 'work', 'note private', 'note district', 'note feeling', 'gone']) {
      expect(text).not.toContain(hidden);
    }
  });

  it('has no district when nothing is shared', () => {
    const s = buildSnapshot([entry('a', 'private', H)], null, NOW);
    expect(s).toEqual({ time: NOW, district: null, entries: [], needs: [] });
    expect(closeAdvice(s)).toBeNull();
  });

  it('reads back a valid snapshot and drops what it does not know', () => {
    const s = buildSnapshot([entry('a', 'full', H, { talk: true, needs: ['heard'] })], { needs: ['time'], time: NOW }, NOW);
    expect(readSnapshot(JSON.parse(JSON.stringify(s)), NOW)).toEqual(s);
    expect(closeAdvice(s)).toEqual({ kind: 'concept', id: 'worry' });
    const odd = readSnapshot(
      {
        time: NOW,
        district: 'nowhere',
        needs: ['touch', 'bogus', 3],
        entries: [
          { time: NOW, feelings: [{ conceptId: 'bogus', intensity: 3 }] },
          { time: NOW, feelings: [{ conceptId: 'calm', intensity: 99 }], talk: 'yes', note: 7 },
          'junk',
        ],
      },
      NOW,
    );
    expect(odd).toEqual({
      time: NOW,
      district: null,
      needs: ['touch'],
      entries: [{ time: NOW, feelings: [{ conceptId: 'calm', intensity: 5 }] }],
    });
    expect(readSnapshot({ time: NOW + 24 * H, entries: [] }, NOW)).toBeNull();
    expect(readSnapshot('x', NOW)).toBeNull();
  });
});
