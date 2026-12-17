import { describe, expect, it } from 'vitest';
import { oklchToOklab, type Lab } from '../gfx/color';
import { Field, WATER } from '../gfx/field';
import { ARRIVAL_MAX, ARRIVAL_MIN, Arrival, centerWeight, gatherMix, pullPoint } from './misty-arrival';

const HUES = [25, 45, 125, 255, 330, 85, 195, 355, 295];
const COLORS: Lab[] = HUES.map((h) => oklchToOklab(0.74, 0.14, h));
const chroma = (c: Lab): number => Math.hypot(c[1], c[2]);
const hue = (c: Lab): number => ((Math.atan2(c[2], c[1]) * 180) / Math.PI + 360) % 360;

describe('Misty arrival', () => {
  it('mixes two drops by area without greying', () => {
    const red = oklchToOklab(0.7, 0.15, 25);
    const blue = oklchToOklab(0.8, 0.1, 255);
    const mix = gatherMix(red, blue, 3, 1);
    expect(chroma(mix)).toBeCloseTo(0.15, 6);
    expect(mix[0]).toBeCloseTo(0.725, 6);
    // A quarter of the way along the shorter arc from 25 deg to 255 deg (through 0).
    expect(hue(mix)).toBeCloseTo((25 - 130 / 4 + 360) % 360, 4);
    // Even opposite hues keep their colour.
    expect(chroma(gatherMix(oklchToOklab(0.7, 0.12, 0), oklchToOklab(0.7, 0.12, 180), 1, 1))).toBeCloseTo(0.12, 6);
  });

  it('pulls half to the largest drop at first and all to the centre later', () => {
    const largest = { x: 100, y: 100 };
    const center = { x: 200, y: 300 };
    expect(pullPoint(largest, center, centerWeight(0))).toEqual({ x: 150, y: 200 });
    expect(pullPoint(largest, center, centerWeight(5))).toEqual(center);
    expect(centerWeight(1)).toBeGreaterThan(0.5);
  });

  it.each([1, 7, 42])('gathers coloured drops into one clear pool of his size at the centre in 3-4 s (seed %i)', (seed) => {
    const field = new Field();
    const arrival = new Arrival(field, { x: 195, y: 422 });
    arrival.start(390, 844, 50, COLORS, seed);
    expect(field.balls.length).toBeGreaterThanOrEqual(ARRIVAL_MIN);
    expect(field.balls.length).toBeLessThanOrEqual(ARRIVAL_MAX);
    expect(new Set(field.balls.map((b) => hue(b.lab).toFixed(1))).size).toBeGreaterThan(6);
    let t = 0;
    for (; t < 6 && !arrival.gathered; t += 1 / 60) {
      arrival.tick(1 / 60);
      field.step(1 / 60);
    }
    expect(arrival.gathered).toBe(true);
    expect(t).toBeGreaterThan(2.5);
    expect(t).toBeLessThan(4.5);
    expect(field.balls).toHaveLength(1);
    const misty = field.balls[0]!;
    expect(misty.r).toBeCloseTo(50, 5);
    expect(Math.hypot(misty.x - 195, misty.y - 422)).toBeLessThan(6);
    misty.lab.forEach((v, k) => expect(v).toBeCloseTo(WATER[k]!, 6));
    arrival.stop();
    expect(field.balls).toHaveLength(0);
  });
});
