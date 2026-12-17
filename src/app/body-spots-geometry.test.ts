import { describe, expect, it } from 'vitest';
import { SPOTS } from '../domain/body-spots';
import { SPOT_SHAPES } from './body-spots-geometry';

describe('body spot geometry', () => {
  it('draws exactly the spots the domain knows', () => {
    const drawn = [...SPOT_SHAPES.front, ...SPOT_SHAPES.back].map((s) => s.id).sort();
    expect(drawn).toEqual([...SPOTS.keys()].sort());
  });
});
