import { describe, expect, it } from 'vitest';
import {
  clampToScreen,
  dockPoint,
  eyeOffset,
  mouthPath,
  rubberBand,
  sideAfterRelease,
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
