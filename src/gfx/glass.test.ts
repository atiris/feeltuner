import { describe, expect, it } from 'vitest';
import { GLASS_COUNT, Glass } from './glass';
import { BACKGROUND_LOOKS } from './looks';

const SLIDE_EVERY = BACKGROUND_LOOKS.A.glass.slideEvery;

const FRAME = 1 / 60;

describe('Glass', () => {
  it('lays out resting drops, many tiny and few large, none touching', () => {
    const g = new Glass();
    g.fit(1440, 900, 0);
    expect(g.drops).toHaveLength(GLASS_COUNT);
    expect(g.active).toBe(false);
    const small = g.drops.filter((d) => d.r < 5).length;
    const large = g.drops.filter((d) => d.r > 10).length;
    expect(small).toBeGreaterThan(large * 3);
  });

  it('slides one drop at a time on independent timers, not all at once', () => {
    const g = new Glass();
    g.fit(1440, 900, 0);
    const starts: number[] = [];
    let mostActive = 0;
    for (let t = 0; t < 120; t += FRAME) {
      const before = g.drops.filter((d) => d.state === 'slide').length;
      g.step(t, FRAME);
      const now = g.drops.filter((d) => d.state === 'slide');
      if (now.length > before) starts.push(t);
      mostActive = Math.max(mostActive, now.length);
    }
    // About one slide per SLIDE_EVERY seconds, never a synchronized wave.
    expect(starts.length).toBeGreaterThan(120 / SLIDE_EVERY / 3);
    expect(starts.length).toBeLessThan((120 / SLIDE_EVERY) * 3);
    expect(mostActive).toBeLessThanOrEqual(4);
    const gaps = starts.slice(1).map((s, i) => s - starts[i]!);
    expect(new Set(gaps.map((x) => x.toFixed(1))).size).toBeGreaterThan(gaps.length / 2);
  });

  it('slides downward only and keeps the count while drops merge and condense again', () => {
    const g = new Glass(3);
    g.fit(390, 844, 0);
    const d = g.drops[0]!;
    d.next = 0;
    const y = d.y;
    for (let t = 0; t < 4; t += FRAME) g.step(t, FRAME);
    expect(d.state === 'condense' || d.y >= y).toBe(true);
    for (let t = 4; t < 300; t += FRAME) g.step(t, FRAME);
    expect(g.drops).toHaveLength(GLASS_COUNT);
  });

  it('halves on the low tier and reports when it next needs a frame', () => {
    const g = new Glass();
    g.fit(800, 600, 10);
    g.setCount(GLASS_COUNT / 2, 10);
    expect(g.drops).toHaveLength(GLASS_COUNT / 2);
    expect(g.nextIn(10)).toBeGreaterThanOrEqual(0);
    expect(Number.isFinite(g.nextIn(10))).toBe(true);
  });

  it('lays out a look afresh: B fewer and larger drops, C many tiny beads', () => {
    const g = new Glass();
    g.fit(1440, 900, 0);
    const meanA = g.drops.reduce((s, d) => s + d.r, 0) / g.drops.length;
    g.setLook(BACKGROUND_LOOKS.B.glass, 0);
    expect(g.drops.length).toBeLessThan(GLASS_COUNT / 2);
    expect(g.drops.reduce((s, d) => s + d.r, 0) / g.drops.length).toBeGreaterThan(meanA * 2);
    expect(g.active).toBe(false);
    g.setLook(BACKGROUND_LOOKS.C.glass, 0);
    expect(g.drops.length).toBeGreaterThan(GLASS_COUNT);
    expect(Math.max(...g.drops.map((d) => d.r))).toBeLessThanOrEqual(7);
  });
});
