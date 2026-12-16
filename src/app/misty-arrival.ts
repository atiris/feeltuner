import { WATER, type Field } from '../gfx/field';
import { unit } from '../gfx/variation';
import type { Point } from './dock-math';

/** Clear droplets that gather into Misty on the first run. */
export const ARRIVAL_DROPS = 6;
/** Seconds the droplets take to drift to the center. */
const DRIFT = 1.7;
/** Seconds the droplets only drift before they start to flow together. */
const GATHER_AFTER = 0.8;

/**
 * Misty's arrival on the liquid field: droplets spread over the screen drift to the
 * center and merge, two by two, into one pool of Misty's size. Pure over the field.
 */
export class Arrival {
  private ids: number[] = [];
  private from = new Map<number, Point>();
  private pairs: [number, number][] = [];
  private age = 0;

  constructor(
    private readonly field: Field,
    private readonly center: Point,
  ) {}

  /** Adds the droplets at spots spread over a vw x vh screen; their areas add up to a pool of `radius`. */
  start(vw: number, vh: number, radius: number): void {
    const r = radius / Math.sqrt(ARRIVAL_DROPS);
    for (let i = 0; i < ARRIVAL_DROPS; i++) {
      const ang = (i / ARRIVAL_DROPS) * Math.PI * 2 + unit(i + 1, 1) * 0.6;
      const reach = 0.3 + unit(i + 1, 2) * 0.12;
      const x = Math.min(Math.max(this.center.x + Math.cos(ang) * vw * reach, r), vw - r);
      const y = Math.min(Math.max(this.center.y + Math.sin(ang) * vh * reach, r), vh - r);
      const id = this.field.add(x, y, r, [...WATER]);
      if (id === null) continue;
      this.from.set(id, { x, y });
      this.ids.push(id);
    }
  }

  /** Advances by `dt` seconds of the field's time: pairs up droplets that are free to flow together. */
  tick(dt: number): void {
    this.age += dt;
    this.ids = this.ids.filter((id) => this.field.get(id));
    this.pairs = this.pairs.filter(([a, b]) => this.field.get(a) && this.field.get(b));
    // Each droplet's target glides from where it appeared to the center, easing in and out.
    const p = Math.min(this.age / DRIFT, 1);
    const e = p * p * (3 - 2 * p);
    for (const id of this.ids) {
      const s = this.from.get(id)!;
      this.field.setTarget(id, s.x + (this.center.x - s.x) * e, s.y + (this.center.y - s.y) * e);
    }
    if (this.age < GATHER_AFTER) return;
    const busy = new Set(this.pairs.flat());
    const free = this.ids.filter((id) => !busy.has(id));
    while (free.length > 1) {
      const a = free.shift()!;
      const pa = this.field.get(a)!;
      let best = 0;
      free.forEach((id, i) => {
        const p = this.field.get(id)!;
        const q = this.field.get(free[best]!)!;
        if (Math.hypot(p.x - pa.x, p.y - pa.y) < Math.hypot(q.x - pa.x, q.y - pa.y)) best = i;
      });
      const b = free.splice(best, 1)[0]!;
      // The pair flows together on its way; the glide above keeps it headed for the center.
      this.field.join(a, b);
      this.pairs.push([a, b]);
    }
  }

  /** The single pool left once every droplet has merged and come to rest near the center. */
  get gathered(): boolean {
    if (this.ids.length !== 1) return false;
    const b = this.field.get(this.ids[0]!);
    return !!b && Math.hypot(b.x - this.center.x, b.y - this.center.y) < 6 && Math.hypot(b.vx, b.vy) < 40;
  }

  /** Takes the droplets off the field (Misty himself takes over, or the welcome closed). */
  stop(): void {
    for (const id of this.ids) this.field.remove(id);
    this.ids = [];
    this.pairs = [];
    this.from.clear();
  }
}
