import { describe, expect, it } from 'vitest';
import {
  clampToScreen,
  dockPoint,
  eyeOffset,
  mouthPath,
  rubberBand,
  beadPoints,
  BEAD,
  BEAD_GAP,
} from './dock-math';

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

describe('dock', () => {
  it('rests centred at the bottom above the safe area', () => {
    expect(dockPoint(390, 844, 32, NO_INSETS)).toEqual({ x: 195, y: 796 });
    expect(dockPoint(390, 844, 32, { ...NO_INSETS, bottom: 20, left: 10, right: 30 })).toEqual({ x: 185, y: 776 });
  });

  it.each([360, 390, 1440])('keeps the beads in his row, on screen, clear of him and of each other at %i px', (vw) => {
    const radius = 50;
    const dock = dockPoint(vw, 844, radius, NO_INSETS);
    const { search, filter, help } = beadPoints(dock, radius, vw, NO_INSETS);
    expect(search.x).toBeLessThan(filter.x);
    expect(filter.x).toBeLessThan(dock.x);
    expect(help.x).toBeGreaterThan(dock.x);
    for (const b of [search, filter, help]) {
      expect(b.y).toBe(dock.y);
      expect(b.x - BEAD / 2).toBeGreaterThanOrEqual(0);
      expect(b.x + BEAD / 2).toBeLessThanOrEqual(vw);
      expect(Math.abs(b.x - dock.x)).toBeGreaterThanOrEqual(radius + BEAD / 2);
    }
    expect(filter.x - search.x).toBeGreaterThanOrEqual(BEAD_GAP);
  });

  it('keeps a dragged drop on screen', () => {
    expect(clampToScreen({ x: -50, y: 900 }, 390, 844, 32)).toEqual({ x: 32, y: 812 });
  });

  it('lets a flung drop stretch at most 12 px past the edge, softly', () => {
    expect(rubberBand({ x: 200, y: 400 }, 390, 844, 32)).toEqual({ x: 200, y: 400 });
    const far = rubberBand({ x: -5000, y: 9000 }, 390, 844, 32);
    expect(far.x).toBeGreaterThanOrEqual(32 - 12);
    expect(far.y).toBeLessThanOrEqual(812 + 12);
    const near = rubberBand({ x: 390 - 32 + 2, y: 400 }, 390, 844, 32);
    expect(near.x).toBeGreaterThan(390 - 32 + 1.5);
    expect(near.x).toBeLessThan(390 - 32 + 2);
    expect(rubberBand({ x: 400, y: 0 }, 390, 844, 32).x).toBeGreaterThan(near.x);
  });
});

describe('kids face', () => {
  it('moves the eyes toward the pointer within a limit', () => {
    expect(eyeOffset(0, 0, 6)).toEqual({ x: 0, y: 0 });
    const far = eyeOffset(1000, 0, 6);
    expect(far.x).toBeCloseTo(6);
    expect(far.y).toBeCloseTo(0);
    expect(Math.hypot(eyeOffset(30, 40, 6).x, eyeOffset(30, 40, 6).y)).toBeLessThan(6);
  });

  it('curves the mouth up for good moods and down for bad ones', () => {
    expect(mouthPath(1)).toBe('M -9 3 Q 0 12.00 9 3');
    expect(mouthPath(-1)).toBe('M -9 3 Q 0 -6.00 9 3');
    expect(mouthPath(5)).toBe(mouthPath(1));
  });
});
