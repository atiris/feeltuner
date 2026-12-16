import { describe, expect, it } from 'vitest';
import {
  budPositions,
  BUD_SPACING,
  clampToScreen,
  dockPoint,
  menuLayout,
  eyeOffset,
  mouthPath,
  placeLabels,
  rubberBand,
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

  it('zig-zags: every pair of buds is at least 64 px apart', () => {
    const buds = budPositions('right', 7, center);
    for (let i = 0; i < buds.length; i++) {
      for (let j = i + 1; j < buds.length; j++) {
        expect(Math.hypot(buds[i]!.x - buds[j]!.x, buds[i]!.y - buds[j]!.y)).toBeGreaterThanOrEqual(64);
      }
    }
    const r = (i: number): number => Math.hypot(buds[i]!.x - center.x, buds[i]!.y - center.y);
    expect(r(1)).toBeGreaterThan(r(0) + 40);
    expect(r(1)).toBeGreaterThan(r(2) + 40);
  });

  it('keeps every bud fully on screen on a small phone and a desktop, both sides', () => {
    for (const [vw, vh] of [[360, 740], [1440, 900]] as const) {
      for (const side of ['left', 'right'] as const) {
        const home = dockPoint(side, vw, vh, 32, NO_INSETS);
        for (const b of budPositions(side, 7, home)) {
          expect(b.x).toBeGreaterThanOrEqual(23);
          expect(b.x).toBeLessThanOrEqual(vw - 23);
          expect(b.y).toBeGreaterThanOrEqual(23);
          expect(b.y).toBeLessThanOrEqual(vh - 23);
        }
      }
    }
  });

  it('is stable between calls', () => {
    expect(budPositions('right', 7, center)).toEqual(budPositions('right', 7, center));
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

describe('menu looks B and C', () => {
  it('keep 44 px targets, 64 px spacing and every bud on screen', () => {
    const scales = Array.from({ length: 8 }, () => 1);
    for (const look of ['B', 'C'] as const) {
      for (const [vw, vh] of [[390, 844], [360, 640], [1440, 900]] as const) {
        for (const side of ['left', 'right'] as const) {
          const home = dockPoint(side, vw, vh, 50, NO_INSETS);
          const buds = menuLayout(look, side, scales, home, vw, vh);
          buds.forEach((b, i) => {
            expect(46 * b.scale).toBeGreaterThanOrEqual(44);
            expect(b.at.x).toBeGreaterThanOrEqual(23);
            expect(b.at.x).toBeLessThanOrEqual(vw - 23);
            expect(b.at.y).toBeGreaterThanOrEqual(23);
            expect(b.at.y).toBeLessThanOrEqual(vh - 23);
            for (const o of buds.slice(i + 1)) {
              expect(Math.hypot(b.at.x - o.at.x, b.at.y - o.at.y)).toBeGreaterThanOrEqual(BUD_SPACING - 0.01);
            }
            expect(Math.hypot(b.at.x - home.x, b.at.y - home.y)).toBeGreaterThanOrEqual(BUD_SPACING);
          });
        }
      }
    }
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
    const labels = buds.map((bud, i) => {
      const d = Math.hypot(bud.x - home.x, bud.y - home.y);
      return { bud, dir: { x: (bud.x - home.x) / d, y: (bud.y - home.y) / d }, w: widths[i]!, h: 28 };
    });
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
