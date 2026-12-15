import { describe, expect, it } from 'vitest';
import { FAMILY_IDS } from '../domain/model';
import { cadencePlan, tonePlan } from './sound';

describe('tonePlan', () => {
  it('gives every family a tone that rises in pitch and brightness with intensity', () => {
    for (const f of FAMILY_IDS) {
      const soft = tonePlan(f, 1);
      const strong = tonePlan(f, 5);
      expect(soft.notes.length).toBeGreaterThan(0);
      expect(strong.notes[0]!.freq).toBeGreaterThan(soft.notes[0]!.freq);
      expect(strong.cutoff).toBeGreaterThan(soft.cutoff);
    }
  });

  it('shapes the families: approach rises, loss falls, calm is a fifth', () => {
    const up = tonePlan('approach', 3).notes.map((n) => n.freq);
    expect(up).toEqual([...up].sort((a, b) => a - b));
    const down = tonePlan('loss', 3).notes.map((n) => n.freq);
    expect(down[1]).toBeLessThan(down[0]!);
    const [a, b] = tonePlan('calm', 3).notes;
    expect(b!.freq / a!.freq).toBeCloseTo(1.5);
  });

  it('keeps every gain gentle and every note finite', () => {
    for (const f of FAMILY_IDS) {
      for (const n of [...tonePlan(f, 5).notes, ...cadencePlan().notes]) {
        expect(n.gain).toBeLessThanOrEqual(0.35);
        expect(n.length).toBeGreaterThan(0);
        expect(Number.isFinite(n.freq)).toBe(true);
      }
    }
  });
});
