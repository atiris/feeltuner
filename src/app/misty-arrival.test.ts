import { describe, expect, it } from 'vitest';
import { oklchToOklab, type Lab } from '../gfx/color';
import { Field } from '../gfx/field';
import { ARRIVAL_MAX, ARRIVAL_MIN, Arrival, centerWeight, pullPoint } from './misty-arrival';

const HUES = [25, 45, 125, 255, 330, 85, 195, 355, 295];
const COLORS: Lab[] = HUES.map((h) => oklchToOklab(0.74, 0.14, h));
const hue = (c: Lab): number => ((Math.atan2(c[2], c[1]) * 180) / Math.PI + 360) % 360;

describe('Misty arrival', () => {
  it('pulls half to the largest drop at first and all to the centre later', () => {
    const largest = { x: 100, y: 100 };
    const center = { x: 200, y: 300 };
    expect(pullPoint(largest, center, centerWeight(0))).toEqual({ x: 150, y: 200 });
    expect(pullPoint(largest, center, centerWeight(5))).toEqual(center);
    expect(centerWeight(1)).toBeGreaterThan(0.5);
  });

  it.each([1, 7, 42])('conserves the area of one glass button throughout gathering (seed %i)', (seed) => {
    const field = new Field();
    const arrival = new Arrival(field, { x: 195, y: 422 });
    arrival.start(390, 844, 50, COLORS, seed);
    expect(field.balls.length).toBeGreaterThanOrEqual(ARRIVAL_MIN);
    expect(field.balls.length).toBeLessThanOrEqual(ARRIVAL_MAX);
    expect(new Set(field.balls.map((b) => hue(b.lab).toFixed(1))).size).toBeGreaterThan(6);
    let t = 0;
    let overlap = 0;
    for (; t < 6 && arrival.glass < 1; t += 1 / 60) {
      arrival.tick(1 / 60);
      field.step(1 / 60);
      if (arrival.glass > 0 && arrival.glass < 1) {
        overlap++;
        expect(Math.sqrt(field.balls.reduce((sum, b) => sum + b.r ** 2, 0))).toBeCloseTo(50, 5);
      }
    }
    expect(arrival.glass).toBe(1);
    expect(overlap).toBeGreaterThan(45);
    expect(t).toBeGreaterThan(1.9);
    expect(t).toBeLessThan(4.5);
    expect(field.balls).toHaveLength(0);
  });
});
