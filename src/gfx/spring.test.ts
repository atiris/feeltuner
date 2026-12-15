import { describe, expect, it } from 'vitest';
import { DropBody, breathPeriod } from './spring';

const FRAME = 1 / 60;

function run(body: DropBody, seconds: number, each?: (t: number) => void): void {
  for (let t = 0; t < seconds; t += FRAME) {
    body.step(FRAME);
    each?.(t);
  }
}

describe('DropBody', () => {
  it('squashes on press, wider and flatter', () => {
    const body = new DropBody({ arousal: 0 });
    body.press();
    run(body, 0.4);
    const s = body.shape();
    expect(s.sy).toBeLessThan(0.9);
    expect(s.sx).toBeGreaterThan(1.08);
  });

  it('wobbles past round after release and then settles', () => {
    const body = new DropBody({ wobble: 0.8, arousal: 0 });
    body.press();
    run(body, 0.5);
    body.release();
    let tallest = 0;
    run(body, 0.6, () => (tallest = Math.max(tallest, body.shape().sy)));
    expect(tallest).toBeGreaterThan(1.03);
    run(body, 3);
    expect(body.moving).toBe(false);
    expect(body.shape().sy).toBeCloseTo(1, 1);
  });

  it('wobbles less when stiff', () => {
    const peak = (wobble: number): number => {
      const body = new DropBody({ wobble, arousal: 0 });
      body.press();
      run(body, 0.5);
      body.release();
      let tallest = 0;
      run(body, 1, () => (tallest = Math.max(tallest, body.shape().sy)));
      return tallest;
    };
    expect(peak(0)).toBeLessThan(peak(1));
  });

  it('leans toward a mouse within range and ignores touch or far pointers', () => {
    const radius = 60;
    const body = new DropBody({ arousal: 0 });
    body.setPointer(radius + 80, 0, radius, true);
    run(body, 2);
    expect(body.shape().leanX).toBeGreaterThan(0.03);
    expect(Math.abs(body.shape().leanY)).toBeLessThan(1e-3);

    body.setPointer(radius + 200, 0, radius, true);
    run(body, 2);
    expect(Math.abs(body.shape().leanX)).toBeLessThan(1e-3);

    body.setPointer(0, radius + 20, radius, false);
    run(body, 2);
    expect(Math.abs(body.shape().leanY)).toBeLessThan(1e-3);
  });

  it('breathes faster with higher arousal', () => {
    expect(breathPeriod(1)).toBeLessThan(breathPeriod(0));
    const crossings = (arousal: number): number => {
      const body = new DropBody({ arousal });
      let prev = body.shape().sy - 1;
      let n = 0;
      run(body, 12, () => {
        const cur = body.shape().sy - 1;
        if (Math.sign(cur) !== Math.sign(prev) && cur !== 0) n++;
        prev = cur;
      });
      return n;
    };
    expect(crossings(1)).toBeGreaterThan(crossings(0) * 2);
  });
});
