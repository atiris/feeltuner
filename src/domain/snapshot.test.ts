import { describe, expect, it } from 'vitest';
import type { Entry } from './entry';
import type { ShareLevel } from './share';
import { buildSnapshot, closeAdvice, currentNeeds, notAboutYou, readSnapshot } from './snapshot';

const NOW = 1_800_000_000_000;
const H = 3_600_000;

const entry = (id: string, level: ShareLevel, ago: number, more: Partial<Entry> = {}): Entry => ({
  id,
  profileId: 'p',
  time: NOW - ago,
  kind: 'mind',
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

  it('carries areas as ids at feeling and full, never the free text, and reads them back', () => {
    const s = buildSnapshot(
      [
        entry('a', 'feeling', H, { areas: ['work', 'other'], areaOther: 'SECRET' }),
        entry('b', 'district', 2 * H, { areas: ['kids'] }),
      ],
      null,
      NOW,
    );
    expect(s.entries).toHaveLength(1);
    expect(s.entries[0]!.areas).toEqual(['work', 'other']);
    expect(JSON.stringify(s)).not.toContain('SECRET');
    const read = readSnapshot(JSON.parse(JSON.stringify(s)), NOW)!;
    expect(read.entries[0]!.areas).toEqual(['work', 'other']);
    const bad = readSnapshot({ ...s, entries: [{ ...s.entries[0], areas: ['bogus'] }] }, NOW)!;
    expect(bad.entries[0]!.areas).toBeUndefined();
  });

  it('tells a partner when a feeling is not about them', () => {
    const snap = (areas: Entry['areas']) => buildSnapshot([entry('a', 'feeling', H, { areas })], null, NOW);
    expect(notAboutYou(snap(['work']))).toBe(true);
    expect(notAboutYou(snap(['work', 'partner']))).toBe(false);
    expect(notAboutYou(snap(['unknown']))).toBe(false);
    expect(notAboutYou(snap(undefined))).toBe(false);
  });

  it('has no district when nothing is shared', () => {
    const s = buildSnapshot([entry('a', 'private', H)], null, NOW);
    expect(s).toEqual({ time: NOW, district: null, entries: [], needs: [] });
    expect(closeAdvice(s, NOW)).toBeNull();
  });

  it('puts the needs first and drops feeling advice that could contradict them', () => {
    const shared = (needs: string[]) =>
      buildSnapshot([entry('a', 'full', H)], { needs: needs as never, time: NOW }, NOW);
    expect(closeAdvice(shared(['touch']), NOW)).toMatchObject({ needs: ['touch'], lead: { kind: 'concept' } });
    expect(closeAdvice(shared(['heard', 'reassure']), NOW)).toEqual({ needs: ['heard', 'reassure'], lead: null });
    expect(closeAdvice(shared(['space']), NOW)).toEqual({ needs: ['space'], lead: null });
    expect(closeAdvice(shared(['space']), NOW + 25 * H)).toMatchObject({ needs: [], lead: { kind: 'concept' } });
  });

  it('sends a needs status with its time and drops one older than a day', () => {
    const fresh = buildSnapshot([], { needs: ['reassure'], time: NOW - H }, NOW);
    expect(fresh).toMatchObject({ needs: ['reassure'], needsTime: NOW - H });
    expect(readSnapshot(JSON.parse(JSON.stringify(fresh)), NOW)).toEqual(fresh);
    expect(buildSnapshot([], { needs: ['reassure'], time: NOW - 25 * H }, NOW)).toEqual({ time: NOW, district: null, entries: [], needs: [] });
  });

  it('lets a received needs status age out on the reader clock', () => {
    const s = buildSnapshot([], { needs: ['heard'], time: NOW - H }, NOW);
    expect(currentNeeds(s, NOW + 22 * H)).toEqual(['heard']);
    expect(currentNeeds(s, NOW + 24 * H)).toEqual([]);
  });

  it('reads back a valid snapshot and drops what it does not know', () => {
    const s = buildSnapshot([entry('a', 'full', H, { talk: true, needs: ['heard'] })], { needs: ['time'], time: NOW }, NOW);
    expect(readSnapshot(JSON.parse(JSON.stringify(s)), NOW)).toEqual(s);
    expect(closeAdvice(s, NOW)).toEqual({ needs: ['time'], lead: { kind: 'concept', id: 'worry' } });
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

  it('keeps received question limits only when they are valid', () => {
    const base = { time: NOW, entries: [], needs: [] };
    expect(readSnapshot({ ...base, questionLimits: { spice: 2, trust: 3, extra: 'x' } }, NOW)?.questionLimits).toEqual({ spice: 2, trust: 3 });
    for (const bad of [{ spice: 4, trust: 3 }, { spice: 1, trust: 0 }, { spice: 1.5, trust: 2 }, 'high', null]) {
      expect(readSnapshot({ ...base, questionLimits: bad }, NOW)).not.toHaveProperty('questionLimits');
    }
  });
});
