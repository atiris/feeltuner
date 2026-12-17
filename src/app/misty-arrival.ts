import { WATER, type Field } from '../gfx/field';
import type { Lab } from '../gfx/color';
import { unit } from '../gfx/variation';
import type { Point } from './dock-math';

/** Fewest and most coloured drops that gather into Misty on the first run. */
export const ARRIVAL_MIN = 8;
export const ARRIVAL_MAX = 12;
/** Seconds until the pull goes all to the centre instead of half to the largest drop. */
const CENTER_FULL = 2;
/** Seconds the last pool takes to lose its colour and turn into clear water. */
export const FADE = 0.6;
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

/**
 * The colour of two gathering drops become (`a` the larger, `wa`, `wb` their areas): the
 * hue turns along the shorter arc by the smaller one's share of the area, the chroma is
 * the larger of the two so nothing greys, the lightness is the area-weighted average.
 */
export function gatherMix(a: Lab, b: Lab, wa: number, wb: number): Lab {
  const sum = wa + wb;
  if (sum <= 0) return a;
  const share = wb / sum;
  const ca = Math.hypot(a[1], a[2]);
  const cb = Math.hypot(b[1], b[2]);
  const l = a[0] + (b[0] - a[0]) * share;
  const c = Math.max(ca, cb);
  const ha = Math.atan2(a[2], a[1]);
  const hb = Math.atan2(b[2], b[1]);
  // A grey drop has no hue to give or keep.
  let h = ha;
  if (ca < 1e-6) h = hb;
  else if (cb >= 1e-6) h = ha + Math.atan2(Math.sin(hb - ha), Math.cos(hb - ha)) * share;
  return [l, c * Math.cos(h), c * Math.sin(h)];
}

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
 * at random spots, drift with a gentle wave toward the largest drop and the centre, merge
 * where they touch, and the last pool at the centre fades into clear water of Misty's
 * size. Pure over the field; `seed` picks the count, sizes, spots and colours.
 */
export class Arrival {
  private drops: Drop[] = [];
  /** Pairs told to flow together that have not merged yet. */
  private joining: [number, number][] = [];
  private age = 0;
  private fading = 0;
  private hue: Lab = WATER;

  constructor(
    private readonly field: Field,
    private readonly center: Point,
  ) {}

  /** Adds the drops over a vw x vh screen in `colors`; their areas add up to a pool of `radius`. */
  start(vw: number, vh: number, radius: number, colors: readonly Lab[], seed: number): void {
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
    if (balls.length === 1) {
      const b = balls[0]!;
      this.drops[0]!.ax = this.center.x;
      this.drops[0]!.ay = this.center.y;
      this.field.setTarget(b.id, this.center.x, this.center.y);
      if (this.fading === 0 && !this.settled(b)) return;
      // The colour fades out into clear water.
      if (this.fading === 0) this.hue = [...b.lab];
      this.fading = Math.min(this.fading + dt, FADE);
      const p = smooth(this.fading / FADE);
      const [l, a, bb] = this.hue;
      b.lab = [l + (WATER[0] - l) * p, a + (WATER[1] - a) * p, bb + (WATER[2] - bb) * p];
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
    // Drops whose edges touch flow together; the pair then drifts as one until it merges.
    const busy = new Set(this.joining.filter(([a, b]) => this.field.get(a) && this.field.get(b)).flat());
    this.joining = this.joining.filter(([a]) => busy.has(a));
    for (let i = 0; i < balls.length; i++) {
      for (let j = i + 1; j < balls.length; j++) {
        const a = balls[i]!;
        const b = balls[j]!;
        if (busy.has(a.id) || busy.has(b.id) || Math.hypot(b.x - a.x, b.y - a.y) > a.r + b.r) continue;
        const [big, small] = a.r >= b.r ? [this.drops[i]!, this.drops[j]!] : [this.drops[j]!, this.drops[i]!];
        this.field.join(a.id, b.id, gatherMix, true);
        this.joining.push([a.id, b.id]);
        busy.add(a.id).add(b.id);
        small.ax = big.ax;
        small.ay = big.ay;
        small.phase = big.phase;
      }
    }
  }

  private settled(b: { x: number; y: number; vx: number; vy: number }): boolean {
    return Math.hypot(b.x - this.center.x, b.y - this.center.y) < 6 && Math.hypot(b.vx, b.vy) < 40;
  }

  /** The single clear pool left at the centre once every drop has merged and lost its colour. */
  get gathered(): boolean {
    return this.drops.length === 1 && this.fading >= FADE;
  }

  /** Takes the drops off the field (Misty himself takes over, or the welcome closed). */
  stop(): void {
    for (const d of this.drops) this.field.remove(d.id);
    this.drops = [];
    this.joining = [];
  }
}
