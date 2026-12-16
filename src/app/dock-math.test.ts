import { describe, expect, it } from 'vitest';
import {
  MENU_REACH,
  budPositions,
  clampToScreen,
  dockPoint,
  eyeOffset,
  mouthPath,
  placeLabels,
  sideAfterRelease,
  type Box,
} from './dock-math';

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

describe('dock', () => {
  it('rests in the bottom corner of the hand side above the safe area', () => {
    expect(dockPoint('right', 390, 844, 32, NO_INSETS)).toEqual({ x: 342, y: 796 });
    expect(dockPoint('left', 390, 844, 32, { ...NO_INSETS, bottom: 20, left: 10 })).toEqual({ x: 58, y: 776 });
  });

  it('docks on the side past the middle, a flick can carry it over', () => {
    expect(sideAfterRelease(300, 0, 390)).toBe('right');
    expect(sideAfterRelease(100, 0, 390)).toBe('left');
    expect(sideAfterRelease(150, 900, 390)).toBe('right');
    expect(sideAfterRelease(250, -900, 390)).toBe('left');
  });

  it('keeps a dragged drop on screen', () => {
    expect(clampToScreen({ x: -50, y: 900 }, 390, 844, 32)).toEqual({ x: 32, y: 812 });
  });
});

describe('menu buds', () => {
  const center = { x: 342, y: 796 };

  it('bend toward the screen center and stay on screen for a right-hand drop', () => {
    const buds = budPositions('right', 7, center);
    expect(buds).toHaveLength(7);
    expect(buds[0]!.x).toBeLessThan(center.x - 150);
    expect(buds[6]!.y).toBeLessThan(center.y - 150);
    for (const b of buds) {
      expect(b.x).toBeGreaterThan(24);
      expect(b.x).toBeLessThan(390 - 24);
      expect(b.y).toBeLessThan(center.y + 1);
    }
  });

  it('keeps neighbours at least a thumb apart', () => {
    const buds = budPositions('right', 7, center);
    for (let i = 1; i < buds.length; i++) {
      expect(Math.hypot(buds[i]!.x - buds[i - 1]!.x, buds[i]!.y - buds[i - 1]!.y)).toBeGreaterThan(46);
    }
  });

  it('mirrors for a left-hand drop', () => {
    const l = budPositions('left', 7, { x: 48, y: 796 });
    const r = budPositions('right', 7, { x: 342, y: 796 });
    l.forEach((b, i) => {
      expect(b.x - 48).toBeCloseTo(342 - r[i]!.x);
      expect(b.y).toBeCloseTo(r[i]!.y);
    });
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

  it('places menu labels apart, clear of the buds and inside the screen', () => {
    // Seven long Slovak labels on the narrowest phone, drop on the right.
    const home = dockPoint('right', 360, 740, 32, NO_INSETS);
    const centers = budPositions('right', 7, home);
    const buds: Box[] = centers.map((c) => ({ ...c, w: 46, h: 46 }));
    const widths = [86, 118, 100, 80, 70, 112, 104];
    const labels = buds.map((bud, i) => ({
      bud,
      dir: { x: (bud.x - home.x) / MENU_REACH, y: (bud.y - home.y) / MENU_REACH },
      w: widths[i]!,
      h: 28,
    }));
    const obstacles = [...buds, { ...home, w: 64, h: 64 }];
    const boxes = placeLabels(labels, obstacles, 360, 740).map((p, i) => ({ ...p, w: widths[i]!, h: 28 }));
    const hit = (a: Box, b: Box): boolean =>
      Math.abs(a.x - b.x) < (a.w + b.w) / 2 && Math.abs(a.y - b.y) < (a.h + b.h) / 2;
    boxes.forEach((b, i) => {
      for (const o of [...obstacles, ...boxes.slice(i + 1)]) expect(hit(b, o)).toBe(false);
      expect(b.x - b.w / 2).toBeGreaterThanOrEqual(8);
      expect(b.x + b.w / 2).toBeLessThanOrEqual(352);
      // Still next to its own bud.
      expect(Math.hypot(b.x - buds[i]!.x, b.y - buds[i]!.y)).toBeLessThan(b.w / 2 + 80);
    });
  });
});
