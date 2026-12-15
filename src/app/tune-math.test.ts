import { describe, expect, it } from 'vitest';
import { blendOf, clampIntensity } from '../domain/entry';
import { DRAIN_BELOW, FAMILY_R_MAX, edgeTarget, familyRadius, intensityRadius, pourSlot, rowSlot } from './tune-math';

const area = { left: 10, top: 100, width: 300, height: 300 };

describe('tune math', () => {
  it('sizes family pools by their share of the leader and drains the unlikely', () => {
    expect(familyRadius(0.4, 0.4)).toBe(FAMILY_R_MAX);
    expect(familyRadius(0.1, 0.4)).toBeLessThan(FAMILY_R_MAX);
    expect(familyRadius(0.4 * DRAIN_BELOW * 0.9, 0.4)).toBe(0);
    expect(familyRadius(0, 0)).toBe(0);
  });

  it('grows a result drop with its strength', () => {
    for (let i = 1; i < 5; i++) expect(intensityRadius(i + 1)).toBeGreaterThan(intensityRadius(i));
    expect(3 * 2 * intensityRadius(5)).toBeLessThan(390);
  });

  it('keeps every slot inside the area', () => {
    for (let i = 0; i < 9; i++) {
      const p = pourSlot(i, 9, area);
      expect(p.x).toBeGreaterThan(area.left);
      expect(p.x).toBeLessThan(area.left + area.width);
      expect(p.y).toBeGreaterThan(area.top);
      expect(p.y).toBeLessThan(area.top + area.height);
    }
    expect(rowSlot(0, 3, area).x).toBeLessThan(rowSlot(2, 3, area).x);
  });

  it('drains toward the nearer side', () => {
    expect(edgeTarget({ x: 50, y: 5 }, 390).x).toBeLessThan(0);
    expect(edgeTarget({ x: 300, y: 5 }, 390).x).toBeGreaterThan(390);
  });

  it('finds curated blends in either order and clamps strength', () => {
    expect(blendOf('joy', 'fear')?.id).toBe('stage_fright');
    expect(blendOf('fear', 'joy')?.id).toBe('stage_fright');
    expect(blendOf('joy', 'anger')).toBeUndefined();
    expect(clampIntensity(9)).toBe(5);
    expect(clampIntensity(-1)).toBe(1);
  });
});
