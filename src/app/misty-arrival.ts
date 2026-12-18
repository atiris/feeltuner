import { WATER, type Field } from '../gfx/field';
import type { Lab } from '../gfx/color';
import { unit } from '../gfx/variation';
import type { Point } from './dock-math';

/** Fewest and most coloured drops that gather into Misty on the first run. */
export const ARRIVAL_MIN = 8;
export const ARRIVAL_MAX = 12;
/** Seconds until the pull goes all to the centre instead of half to the largest drop. */
const CENTER_FULL = 2;
/** The gentle wave sideways to each drop's path: amplitude in px and frequency in Hz. */
const WAVE_PX = 7;
const WAVE_HZ = 0.55;
/** How fast a drop's anchor closes in on where it is pulled, per second, at the start and at the end. */
const RATE_FROM = 0.7;
const RATE_TO = 2.8;

const smooth = (p: number): number => {
  const q = Math.min(Math.max(p, 0), 1);
  return q * q * (3 - 2 * q);
};

/** The share of the pull that goes to the centre (the rest to the largest drop), `age` seconds in. */
export const centerWeight = (age: number): number => 0.5 + 0.5 * smooth(age / CENTER_FULL);

/** Where a drop is pulled: a blend of the largest drop and the centre, `wc` the centre's share. */
export const pullPoint = (largest: Point, center: Point, wc: number): Point => ({
  x: largest.x + (center.x - largest.x) * wc,
  y: largest.y + (center.y - largest.y) * wc,
});

interface Drop {
  id: number;
  /** The point the drop drifts along; the wave is added on top. */
  ax: number;
  ay: number;
  /** The wave's phase in radians. */
  phase: number;
}

/**
 * Misty's arrival on the liquid field: drops in the colours of the feeling families appear
 * at random spots and drift towards the centre. The glass shader combines their
 * areas continuously, so no pair is replaced by a bigger, differently lit ball.
 */
export class Arrival {
  private drops: Drop[] = [];
  private age = 0;
  private radius = 0;
  private formingFor = 0;
  /** Final approach to the centre, where the last traces of dye clear. */
  get glass(): number {
    return smooth(this.formingFor / 0.95);
  }

  constructor(
    private readonly field: Field,
    private readonly center: Point,
  ) {}

  /** Adds the drops over a vw x vh screen in `colors`; their areas add up to a pool of `radius`. */
  start(vw: number, vh: number, radius: number, colors: readonly Lab[], seed: number): void {
    this.radius = radius;
    const rnd = (k: number): number => unit(seed, k);
    const n = ARRIVAL_MIN + Math.floor(rnd(0) * (ARRIVAL_MAX - ARRIVAL_MIN + 1));
    const weights = Array.from({ length: n }, (_, i) => 0.35 + rnd(10 + i));
    const total = weights.reduce((s, w) => s + w, 0);
    const turn = Math.floor(rnd(1) * colors.length);
    const placed: { x: number; y: number; r: number }[] = [];
    weights.forEach((w, i) => {
      const r = radius * Math.sqrt(w / total);
      const pad = r + 12;
      let x = 0;
      let y = 0;
      // A free spot away from the centre and the other drops; the last try is kept.
      for (let k = 0; k < 24; k++) {
        x = pad + rnd(100 + i * 50 + k * 2) * Math.max(vw - 2 * pad, 0);
        y = pad + rnd(101 + i * 50 + k * 2) * Math.max(vh - 2 * pad, 0);
        const clear =
          Math.hypot(x - this.center.x, y - this.center.y) > radius * 2.2 &&
          placed.every((p) => Math.hypot(p.x - x, p.y - y) > p.r + r + 16);
        if (clear) break;
      }
      const id = this.field.add(x, y, r, [...(colors[(turn + i) % colors.length] ?? WATER)]);
      if (id === null) return;
      this.field.grab(id, x, y); // Allow overlap without the field's usual repulsion.
      placed.push({ x, y, r });
      this.drops.push({ id, ax: x, ay: y, phase: rnd(20 + i) * Math.PI * 2 });
    });
  }

  /** Advances by `dt` seconds of the field's time. */
  tick(dt: number): void {
    this.age += dt;
    this.drops = this.drops.filter((d) => this.field.get(d.id));
    const balls = this.drops.map((d) => this.field.get(d.id)!);
    if (!balls.length) return;
    if (this.formingFor > 0 || balls.every(b => Math.hypot(b.x - this.center.x, b.y - this.center.y) < this.radius * 1.65)) {
      for (const b of balls) {
        const pull = 0.22 + 0.24 * this.glass;
        this.field.drag(b.id, b.x + (this.center.x - b.x) * pull, b.y + (this.center.y - b.y) * pull);
      }
      this.formingFor += dt;
      if (this.glass === 1) this.stop();
      return;
    }
    const largest = balls.reduce((m, b) => (b.r > m.r ? b : m));
    const pull = pullPoint(largest, this.center, centerWeight(this.age));
    const rate = RATE_FROM + (RATE_TO - RATE_FROM) * smooth(this.age / CENTER_FULL);
    const ease = 1 - Math.exp(-rate * dt);
    this.drops.forEach((d, i) => {
      const to = balls[i] === largest ? this.center : pull;
      const dx = to.x - d.ax;
      const dy = to.y - d.ay;
      d.ax += dx * ease;
      d.ay += dy * ease;
      const dist = Math.hypot(dx, dy);
      const wave = dist > 1e-3 ? (WAVE_PX * Math.min(dist / 80, 1) * Math.sin(this.age * WAVE_HZ * Math.PI * 2 + d.phase)) / dist : 0;
      this.field.setTarget(d.id, d.ax - dy * wave, d.ay + dx * wave);
    });
  }

  /** Takes the drops off the field (Misty himself takes over, or the welcome closed). */
  stop(): void {
    for (const d of this.drops) this.field.remove(d.id);
    this.drops = [];
  }
}
