import { describe, expect, it } from 'vitest';
import { regionSpots, SPOTS } from '../domain/body-spots';
import { OUTLINE, SHAPE_BY_ID, SPOT_SHAPES } from './body-spots-geometry';

describe('body spot geometry', () => {
  it('draws exactly the spots the domain knows', () => {
    const drawn = [...SPOT_SHAPES.front, ...SPOT_SHAPES.back].map((s) => s.id).sort();
    expect(drawn).toEqual([...SPOTS.keys()].sort());
  });

  it('raises only the right hand of the person seen from behind', () => {
    expect(OUTLINE.back[0]!.d).not.toBe(OUTLINE.back[1]!.d);
    expect(OUTLINE.front[0]!.d).toBe(OUTLINE.front[1]!.d);
    expect(SHAPE_BY_ID.get('back.right-hand')!.d).not.toBe(SHAPE_BY_ID.get('back.left-hand')!.d);
    expect(SHAPE_BY_ID.get('front.right-hand')!.d).toBe(SHAPE_BY_ID.get('front.left-hand')!.d);
  });

  it('lights a region-only mark on all spots of its region', () => {
    expect(regionSpots('hands').sort()).toEqual(['back.left-hand', 'back.right-hand', 'front.left-hand', 'front.right-hand']);
    expect(regionSpots('heart')).toEqual(['front.chest']);
    expect(regionSpots('whole')).toEqual([]);
  });
});
