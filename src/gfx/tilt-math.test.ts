import { describe, expect, it } from 'vitest';
import { newTilt, stepOrientation, stepPointer } from './tilt-math';

function run(s: ReturnType<typeof newTilt>, beta: number, gamma: number, seconds: number): void {
  for (let t = 0; t < seconds; t += 1 / 60) stepOrientation(s, beta, gamma, 1 / 60);
}

describe('tilt math', () => {
  it('starts neutral at whatever angle the phone is held', () => {
    const s = newTilt();
    stepOrientation(s, 70, -20, 1 / 60);
    expect(Math.abs(s.x)).toBeLessThan(0.001);
    expect(Math.abs(s.y)).toBeLessThan(0.001);
  });

  it('follows a tilt, damped and clamped', () => {
    const s = newTilt();
    run(s, 40, 0, 0.1);
    run(s, 40, 15, 0.3);
    expect(s.x).toBeGreaterThan(0.1);
    expect(s.x).toBeLessThan(0.5);
    run(s, 40, 90, 1);
    expect(s.x).toBeLessThanOrEqual(1);
  });

  it('re-centres a held tilt in a few seconds', () => {
    const s = newTilt();
    run(s, 40, 0, 0.1);
    run(s, 40, 25, 0.5);
    const early = s.x;
    run(s, 40, 25, 20);
    expect(early).toBeGreaterThan(0.5);
    expect(Math.abs(s.x)).toBeLessThan(0.02);
  });

  it('gives the pointer 30% of the effect', () => {
    const s = newTilt();
    for (let i = 0; i < 120; i++) stepPointer(s, 400, 0, 400, 800, 1 / 60);
    expect(s.x).toBeCloseTo(0.3, 2);
    expect(s.y).toBeCloseTo(-0.3, 2);
  });
});
