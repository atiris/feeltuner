import { describe, expect, it } from 'vitest';
import { mergeLab, mixLab, oklchToOklab, type Lab } from './color';
import { BLEND, Field, MAX_BALLS, POUR_LIFE, RIPPLE_LIFE, sampleField } from './field';

const FRAME = 1 / 60;
const RED: Lab = oklchToOklab(0.68, 0.15, 25);
const BLUE: Lab = oklchToOklab(0.68, 0.15, 255);
const YELLOW: Lab = oklchToOklab(0.68, 0.15, 85);

const run = (f: Field, seconds: number): void => {
  for (let t = 0; t < seconds; t += FRAME) f.step(FRAME);
};
const chroma = ([, a, b]: Lab): number => Math.hypot(a, b);
const totalArea = (f: Field): number => f.pools.reduce((s, b) => s + b.r * b.r, 0);

describe('mixLab', () => {
  it('keeps the colorfulness when two hues mix (no muddy middle)', () => {
    const mid = mixLab([RED, YELLOW], [1, 1]);
    expect(chroma(mid)).toBeCloseTo(0.15, 3);
    expect(mid[0]).toBeCloseTo(0.68, 3);
  });

  it('weights the mix toward the larger share', () => {
    const mostlyRed = mixLab([RED, BLUE], [9, 1]);
    const toRed = Math.hypot(mostlyRed[1] - RED[1], mostlyRed[2] - RED[2]);
    const toBlue = Math.hypot(mostlyRed[1] - BLUE[1], mostlyRed[2] - BLUE[2]);
    expect(toRed).toBeLessThan(toBlue);
  });
});

describe('mergeLab', () => {
  const hue = ([, a, b]: Lab): number => ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360;

  it('lets the larger pool keep its hue when the two are far apart (calm + connection)', () => {
    const calm = oklchToOklab(0.74, 0.14, 195);
    const connection = oklchToOklab(0.74, 0.14, 355);
    const merged = mergeLab(calm, connection, 1, 1);
    expect(chroma(merged)).toBeCloseTo(0.14, 3);
    expect(Math.abs(hue(merged) - 195)).toBeLessThan(15);
  });

  it('blends close hues nearly by share', () => {
    const merged = mergeLab(RED, YELLOW, 1, 1);
    expect(hue(merged)).toBeGreaterThan(40);
    expect(hue(merged)).toBeLessThan(55);
  });
});

describe('Field', () => {
  it('pulls a pool to its target and comes to rest', () => {
    const f = new Field();
    const id = f.add(0, 0, 40, RED)!;
    f.setTarget(id, 200, 100);
    run(f, 3);
    const b = f.get(id)!;
    expect(b.x).toBeCloseTo(200, 0);
    expect(b.y).toBeCloseTo(100, 0);
    expect(f.moving).toBe(false);
  });

  it('pushes overlapping free pools apart', () => {
    const f = new Field();
    const a = f.add(0, 0, 40, RED)!;
    const b = f.add(10, 0, 40, BLUE)!;
    run(f, 3);
    const d = Math.hypot(f.get(a)!.x - f.get(b)!.x, f.get(a)!.y - f.get(b)!.y);
    expect(d).toBeGreaterThan(50);
  });

  it('merges joined pools into one, keeping their area and mixing the color', () => {
    const f = new Field();
    const a = f.add(0, 0, 40, RED)!;
    const b = f.add(200, 0, 30, YELLOW)!;
    const before = totalArea(f);
    f.join(a, b);
    run(f, 4);
    expect(f.pools).toHaveLength(1);
    expect(totalArea(f)).toBeCloseTo(before, 6);
    const merged = f.pools[0]!;
    expect(merged.id).toBe(a);
    expect(chroma(merged.lab)).toBeGreaterThan(0.14);
    expect(f.drain()).toEqual([expect.objectContaining({ type: 'merge' })]);
    expect(f.drain()).toEqual([]);
  });

  it('joins a dragged pool dropped onto another', () => {
    const f = new Field();
    const a = f.add(0, 0, 40, RED)!;
    const b = f.add(300, 0, 40, BLUE)!;
    f.grab(a, 0, 0);
    f.drag(a, 290, 10);
    run(f, 1);
    expect(f.release(a)).toBe(b);
    run(f, 4);
    expect(f.pools).toHaveLength(1);
  });

  it('joins at first real contact, not before', () => {
    const f = new Field();
    const a = f.add(0, 0, 30, RED)!;
    const b = f.add(300, 0, 20, BLUE)!;
    // Outlines 3 px apart: no join.
    f.grab(a, 0, 0);
    f.drag(a, 247, 0);
    run(f, 1);
    expect(f.release(a)).toBeNull();
    // Overlapping by 3 px (contact across ~50 % of the smaller width): they join.
    f.grab(a, 247, 0);
    f.drag(a, 253, 0);
    run(f, 1);
    expect(f.release(a)).toBe(b);
  });

  it('splits a pool into children of equal total area that spread out', () => {
    const f = new Field();
    const id = f.add(100, 100, 60, BLUE)!;
    const before = totalArea(f);
    const kids = f.split(id, 3);
    expect(kids).toHaveLength(3);
    expect(f.get(id)).toBeUndefined();
    expect(totalArea(f)).toBeCloseTo(before, 6);
    run(f, 3);
    for (const k of kids) {
      const c = f.get(k)!;
      expect(Math.hypot(c.x - 100, c.y - 100)).toBeGreaterThan(c.r * 0.8);
    }
  });

  it('respects its capacity', () => {
    const f = new Field();
    for (let i = 0; i < MAX_BALLS; i++) expect(f.add(i * 10, 0, 5, RED)).not.toBeNull();
    expect(f.add(0, 0, 5, RED)).toBeNull();
    expect(f.split(1, 3)).toEqual([]);
  });

  it('spills droplets that evaporate and a ripple that fades', () => {
    const f = new Field();
    f.add(0, 0, 40, RED);
    f.spill(120, 0);
    expect(f.balls.length).toBeGreaterThan(1);
    expect(f.balls.at(-1)!.lab).toEqual(RED);
    expect(f.ripples).toHaveLength(1);
    run(f, Math.max(RIPPLE_LIFE, 2));
    expect(f.balls).toHaveLength(1);
    expect(f.ripples).toHaveLength(0);
    run(f, 2);
    expect(f.moving).toBe(false);
  });

  it('keeps a tap drop that dries in real time and joins only other tap drops', () => {
    const f = new Field();
    const pool = f.add(0, 0, 40, RED)!;
    const a = f.spill(200, 0, 5, true)!;
    const b = f.spill(260, 0, 5, true)!;
    run(f, 2);
    expect(f.get(a)).toBeDefined();
    expect(f.moving).toBe(false);
    expect(f.drying).toBe(true);
    // Dropped on the lasting pool it does not join; dropped on another tap drop it does.
    f.grab(a, 10, 0);
    run(f, 0.5);
    expect(f.release(a)).toBeNull();
    f.grab(a, 260, 0);
    run(f, 0.5);
    expect(f.release(a)).toBe(b);
    run(f, 2);
    expect(f.pools.filter((p) => p.dry > 0)).toHaveLength(1);
    f.evaporate(30);
    expect(f.pools.find((p) => p.dry > 0)!.r).toBeLessThan(15);
    f.evaporate(31);
    expect(f.drying).toBe(false);
    expect(f.pools.map((p) => p.id)).toEqual([pool]);
  });

  it('pours droplets that fly to the target and evaporate there', () => {
    const f = new Field();
    const pool = f.add(300, 0, 30, BLUE)!;
    f.pour(0, 0, 0, 600, RED, 6);
    const drops = f.balls.filter((b) => b.life > 0);
    expect(drops).toHaveLength(6);
    expect(drops.every((b) => b.lab.join() === RED.join())).toBe(true);
    run(f, 0.32);
    for (const b of drops) expect(Math.hypot(b.x, b.y - 600)).toBeLessThan(600 * 0.3);
    run(f, POUR_LIFE);
    expect(f.balls.map((b) => b.id)).toEqual([pool]);
    expect(f.get(pool)!.lab).toEqual(BLUE);
  });

  it('pours no more droplets than the field holds', () => {
    const f = new Field();
    f.capacity = 3;
    f.pour(0, 0, 100, 100, RED, 6);
    expect(f.balls).toHaveLength(3);
  });

  it('settles at once for the static tier', () => {
    const f = new Field();
    const id = f.add(0, 0, 40, RED)!;
    f.setTarget(id, 100, 0);
    f.settle();
    expect(f.moving).toBe(false);
    expect(f.get(id)!.x).toBeCloseTo(100, 0);
  });
});

describe('sampleField', () => {
  it('bridges two close pools and keeps distant ones apart', () => {
    const f = new Field();
    f.add(0, 0, 40, RED);
    f.add(80 + BLEND * 0.3, 0, 40, BLUE);
    const mid = (80 + BLEND * 0.3) / 2;
    expect(sampleField(f.balls, mid, 0).d).toBeLessThan(0);
    const g = new Field();
    g.add(0, 0, 40, RED);
    g.add(80 + BLEND, 0, 40, BLUE);
    expect(sampleField(g.balls, (80 + BLEND) / 2, 0).d).toBeGreaterThan(0);
  });

  it('shows each pool its own color inside and a vivid mix at the seam', () => {
    const f = new Field();
    f.add(0, 0, 40, RED);
    f.add(84, 0, 40, YELLOW);
    const inRed = sampleField(f.balls, -20, 0).lab;
    expect(Math.hypot(inRed[1] - RED[1], inRed[2] - RED[2])).toBeLessThan(0.02);
    expect(chroma(sampleField(f.balls, 42, 0).lab)).toBeGreaterThan(0.14);
  });

  it('points the gradient outward', () => {
    const f = new Field();
    f.add(0, 0, 40, RED);
    const s = sampleField(f.balls, 30, 0);
    expect(s.gx).toBeGreaterThan(0.9);
    // A resting pool is a slight oval of its own, so the distance is near, not exact.
    expect(s.d).toBeCloseTo(-10, 0);
  });
});
