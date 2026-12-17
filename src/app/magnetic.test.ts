import { describe, expect, it } from 'vitest';
import { magnetOffset } from './magnetic';

const rect = { left: 100, top: 100, width: 60, height: 60 };
const params = { reach: 1.4, pull: 1, spring: 1 };

describe('magnetOffset', () => {
  it('rests outside the reach', () => {
    expect(magnetOffset({ x: 400, y: 130 }, rect, params)).toEqual({ x: 0, y: 0, sx: 1, sy: 1 });
  });

  it('leans toward the pointer and stretches along that axis', () => {
    const m = magnetOffset({ x: 190, y: 130 }, rect, params);
    expect(m.x).toBeGreaterThan(0);
    expect(m.y).toBeCloseTo(0);
    expect(m.sx).toBeGreaterThan(1);
    expect(m.sy).toBeLessThan(1);
  });

  it('caps the pull at 6 px and at 10 % of a small element', () => {
    expect(Math.abs(magnetOffset({ x: 131, y: 130 }, rect, params).x)).toBeLessThanOrEqual(6);
    const small = { left: 0, top: 0, width: 20, height: 20 };
    expect(Math.abs(magnetOffset({ x: 11, y: 10 }, small, params).x)).toBeLessThanOrEqual(2);
  });
});
