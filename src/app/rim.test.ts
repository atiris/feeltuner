import { describe, expect, it } from 'vitest';
import { REST, RIM_MAX, capsule, rimOffset, surfaceLight } from './rim';

const centre = { x: 100, y: 100 };
const params = { reach: 1.5, pull: 1, spring: 1 };

describe('rimOffset', () => {
  it('rests outside the reach and on the centre', () => {
    expect(rimOffset({ x: 131, y: 100 }, centre, 20, params)).toBe(REST);
    expect(rimOffset({ x: 101, y: 100 }, centre, 20, params)).toBe(REST);
  });

  it('bulges toward the pointer, strongest at the rim and capped at 12 % of the radius', () => {
    const atRim = rimOffset({ x: 100, y: 120 }, centre, 20, params);
    expect(atRim.ux).toBeCloseTo(0);
    expect(atRim.uy).toBeCloseTo(1);
    expect(atRim.amount).toBeCloseTo(20 * RIM_MAX);
    const farther = rimOffset({ x: 100, y: 126 }, centre, 20, params);
    expect(farther.amount).toBeGreaterThan(0);
    expect(farther.amount).toBeLessThan(atRim.amount);
  });

  it('narrows the bulge as the pointer comes near', () => {
    const far = rimOffset({ x: 128, y: 100 }, centre, 20, params);
    const near = rimOffset({ x: 121, y: 100 }, centre, 20, params);
    expect(near.width).toBeLessThan(far.width);
  });
});

it('keeps the light on across the centre and fades it beyond the edge', () => {
  expect(surfaceLight(centre, centre, 20).amount).toBe(1);
  expect(surfaceLight({ x: 99, y: 100 }, centre, 20).ux).toBeCloseTo(-0.05);
  expect(surfaceLight({ x: 101, y: 100 }, centre, 20).ux).toBeCloseTo(0.05);
  expect(surfaceLight({ x: 122, y: 100 }, centre, 20).amount).toBeCloseTo(0.5);
  expect(surfaceLight({ x: 128, y: 100 }, centre, 20)).toBe(REST);
});

describe('capsule', () => {
  it('is the box itself for a round control', () => {
    expect(capsule({ x: 140, y: 90 }, centre, 48, 48)).toEqual({ centre, radius: 24 });
  });

  it('centres a pill on the nearest point of its long axis, radius half its height', () => {
    // A 200 x 48 pill: its axis runs from x 24 to x 176 around the centre 100.
    expect(capsule({ x: 150, y: 70 }, centre, 200, 48)).toEqual({ centre: { x: 150, y: 100 }, radius: 24 });
    expect(capsule({ x: 300, y: 130 }, centre, 200, 48)).toEqual({ centre: { x: 176, y: 100 }, radius: 24 });
    expect(capsule({ x: -50, y: 100 }, centre, 200, 48).centre).toEqual({ x: 24, y: 100 });
  });

  it('lights a pill from its nearest edge as a bead of its height', () => {
    const pointer = { x: 190, y: 100 };
    const g = capsule(pointer, centre, 200, 48);
    expect(surfaceLight(pointer, g.centre, g.radius)).toEqual(surfaceLight({ x: 138, y: 100 }, { x: 124, y: 100 }, 24));
    const below = { x: 100, y: 160 };
    expect(surfaceLight(below, capsule(below, centre, 200, 48).centre, 24)).toBe(REST);
  });
});
