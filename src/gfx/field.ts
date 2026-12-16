import { mergeLab, mixLab, type Lab } from './color';
import { unit } from './variation';

/**
 * The liquid field: colored pools (metaballs) that drift to their targets, push softly
 * apart, merge when told to join and split into children, plus the spill droplets and
 * ripple rings of a tap. Pure and deterministic, in CSS px with y down; the renderers
 * only read `balls` and `ripples`.
 */

export interface Ball {
  readonly id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Radius in CSS px; a droplet's shrinks while it evaporates. */
  r: number;
  lab: Lab;
  /** Where the ball wants to rest. */
  tx: number;
  ty: number;
  /** Follows the pointer tightly and ignores repulsion while dragged. */
  held: boolean;
  /** Spill droplet: seconds left before it is gone; 0 for a pool. */
  life: number;
  /** A droplet's or drying drop's radius at birth. */
  r0: number;
  /** A tap's lasting drop: seconds of real time before it has dried; 0 for any other. */
  dry: number;
  /** Water in the background (a tap's drops, clear pond water): drawn faint, never over the feelings. */
  faint: boolean;
}

export interface Ripple {
  x: number;
  y: number;
  /** Seconds since the tap. */
  age: number;
}

export interface FieldEvent {
  type: 'merge';
  x: number;
  y: number;
  r: number;
  lab: Lab;
}

/** Most balls the field holds; the `low` tier lowers `capacity`. */
export const MAX_BALLS = 64;
export const MAX_RIPPLES = 8;
export const RIPPLE_LIFE = 1.1;
export const DROPLET_LIFE = 1.3;
/** A poured droplet's life: it reaches its target at about half of it. */
export const POUR_LIFE = 0.7;
/** Seconds a tap's lasting drop takes to dry. */
export const DRY_LIFE = 60;
/** Radius of a tap's lasting drop, CSS px. */
const TAP_DROP_R = 12;
/** Smooth-min blend radius in CSS px: pools closer than half of it bridge. */
export const BLEND = 36;
/** Speed (px/s) at which a ball is stretched by 1/3 along its motion. */
const STRETCH_SPEED = 1500;
const MAX_STRETCH = 0.35;
/** Most a resting ball is drawn out into an oval. */
const REST_STRETCH = 0.09;

/** Clear water for a spill far from any pool. */
export const WATER: Lab = [0.86, -0.02, -0.04];

const SUBSTEP = 1 / 120;
const TARGET_K = 40;
const TARGET_C = 2 * 0.72 * Math.sqrt(TARGET_K);
const HELD_K = 700;
const HELD_C = 2 * 0.9 * Math.sqrt(HELD_K);
const DROPLET_K = 34;
const DROPLET_C = 2 * 0.3 * Math.sqrt(DROPLET_K);
const JOIN_K = 70;
const REPEL_K = 140;
/** Free pools keep their edges this fraction of the radii sum apart. */
const REPEL_GAP = 0.98;
const SPLIT_SPEED = 260;
const REST_POS = 0.3;
const REST_VEL = 0.5;

const area = (b: Ball): number => b.r * b.r;

/**
 * Two drops of radii `ra`, `rb` whose centers lie `d` apart touch enough to flow
 * together: their outlines overlap by a tenth of the smaller radius, where the contact
 * runs across about 40 % of the smaller drop's width. Water joins at first real contact.
 */
export const inContact = (d: number, ra: number, rb: number): boolean => d < ra + rb - 0.1 * Math.min(ra, rb);

export class Field {
  readonly balls: Ball[] = [];
  readonly ripples: Ripple[] = [];
  capacity = MAX_BALLS;
  private joins: [number, number][] = [];
  private events: FieldEvent[] = [];
  private nextId = 1;
  private carry = 0;
  private seed = 1;

  get(id: number): Ball | undefined {
    return this.balls.find((b) => b.id === id);
  }

  get pools(): Ball[] {
    return this.balls.filter((b) => b.life === 0);
  }

  /** Adds a pool resting at (x, y); null when the field is full. */
  add(x: number, y: number, r: number, lab: Lab, faint = false): number | null {
    if (this.balls.length >= this.capacity) return null;
    return this.push({ x, y, r, lab, tx: x, ty: y, faint }).id;
  }

  remove(id: number): void {
    const i = this.balls.findIndex((b) => b.id === id);
    if (i >= 0) this.balls.splice(i, 1);
    this.joins = this.joins.filter(([a, b]) => a !== id && b !== id);
  }

  clear(): void {
    this.balls.length = 0;
    this.ripples.length = 0;
    this.joins = [];
    this.events = [];
  }

  setTarget(id: number, x: number, y: number): void {
    const b = this.get(id);
    if (!b) return;
    b.tx = x;
    b.ty = y;
  }

  /** The topmost pool under the point, if any. */
  hit(x: number, y: number): Ball | null {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i]!;
      if (b.life === 0 && Math.hypot(x - b.x, y - b.y) <= Math.max(b.r, 22)) return b;
    }
    return null;
  }

  /** The pool whose edge is nearest to the point, within `range` px of it. */
  nearest(x: number, y: number, range: number): Ball | null {
    let best: Ball | null = null;
    let bestEdge = range;
    for (const b of this.pools) {
      const edge = Math.hypot(x - b.x, y - b.y) - b.r;
      if (edge <= bestEdge) {
        best = b;
        bestEdge = edge;
      }
    }
    return best;
  }

  grab(id: number, x: number, y: number): void {
    const b = this.get(id);
    if (!b) return;
    b.held = true;
    b.tx = x;
    b.ty = y;
    // A dragged pool leaves any merge it was part of.
    this.joins = this.joins.filter(([p, q]) => p !== id && q !== id);
  }

  drag(id: number, x: number, y: number): void {
    const b = this.get(id);
    if (b?.held) {
      b.tx = x;
      b.ty = y;
    }
  }

  /**
   * Lets go of a dragged pool where it is. Dropped onto another pool, the two join;
   * returns the id of the pool it joins, else null.
   */
  release(id: number): number | null {
    const b = this.get(id);
    if (!b?.held) return null;
    b.held = false;
    b.tx = b.x;
    b.ty = b.y;
    let other: Ball | null = null;
    let best = Infinity;
    for (const o of this.pools) {
      // A drying tap drop only joins another; it never waters a lasting pool down.
      if (o === b || o.dry > 0 !== b.dry > 0) continue;
      const d = Math.hypot(o.x - b.x, o.y - b.y);
      if (inContact(d, o.r, b.r) && d < best) {
        other = o;
        best = d;
      }
    }
    if (!other) return null;
    this.join(b.id, other.id);
    return other.id;
  }

  /** Tells two pools to flow together; they become one when they overlap enough. */
  join(a: number, b: number): void {
    const pa = this.get(a);
    const pb = this.get(b);
    if (!pa || !pb || a === b || pa.life || pb.life) return;
    this.joins = this.joins.filter(([p, q]) => p !== a && q !== a && p !== b && q !== b);
    this.joins.push([a, b]);
    const wa = area(pa);
    const wb = area(pb);
    const mx = (pa.x * wa + pb.x * wb) / (wa + wb);
    const my = (pa.y * wa + pb.y * wb) / (wa + wb);
    pa.tx = pb.tx = mx;
    pa.ty = pb.ty = my;
  }

  /** Splits a pool into `n` children of equal area that spread around it. */
  split(id: number, n: number): number[] {
    const src = this.get(id);
    if (!src || src.life) return [];
    const count = Math.min(Math.max(2, Math.round(n)), 6, this.capacity - this.balls.length + 1);
    if (count < 2) return [];
    this.remove(id);
    const r = src.r / Math.sqrt(count);
    const turn = this.random() * Math.PI * 2;
    const ids: number[] = [];
    for (let i = 0; i < count; i++) {
      const ang = turn + (i * Math.PI * 2) / count;
      const dx = Math.cos(ang);
      const dy = Math.sin(ang);
      const reach = r * 1.25;
      const b = this.push({
        x: src.x + dx * r * 0.3,
        y: src.y + dy * r * 0.3,
        r,
        lab: [...src.lab],
        tx: src.tx + dx * reach,
        ty: src.ty + dy * reach,
        faint: src.faint,
      });
      b.vx = src.vx + dx * SPLIT_SPEED;
      b.vy = src.vy + dy * SPLIT_SPEED;
      ids.push(b.id);
    }
    return ids;
  }

  /** A ripple ring from (x, y). */
  ripple(x: number, y: number): void {
    if (this.ripples.length >= MAX_RIPPLES) this.ripples.shift();
    this.ripples.push({ x, y, age: 0 });
  }

  /**
   * A tap on empty space: a ripple ring and a few droplets in the color of the nearest
   * pool (else clear water) that fly out, fall back together and evaporate. With `keep`
   * the ring leaves one faint drop instead, which can be played with and dries over
   * DRY_LIFE; returns its id.
   */
  spill(x: number, y: number, count = 5, keep = false): number | null {
    this.ripple(x, y);
    const lab = this.nearest(x, y, 160)?.lab ?? WATER;
    let kept: number | null = null;
    if (keep && this.balls.length < this.capacity) {
      // It appears at its own size and only slips a little way down.
      const b = this.push({ x, y, r: TAP_DROP_R, lab: [...lab], tx: x, ty: y + TAP_DROP_R, faint: true });
      b.r0 = TAP_DROP_R;
      b.dry = DRY_LIFE;
      kept = b.id;
    }
    // No splash around a kept drop: the droplets would blend into one large blob that
    // then shrinks at once.
    const free = kept === null ? Math.min(count, this.capacity - this.balls.length) : 0;
    const turn = this.random() * Math.PI * 2;
    for (let i = 0; i < free; i++) {
      const ang = turn + (i * Math.PI * 2) / free + (this.random() - 0.5) * 0.6;
      const speed = 170 + this.random() * 130;
      const r = 4 + this.random() * 5;
      const b = this.push({ x, y, r, lab: [...lab], tx: x, ty: y, faint: true });
      b.vx = Math.cos(ang) * speed;
      b.vy = Math.sin(ang) * speed;
      b.life = DROPLET_LIFE * (0.85 + this.random() * 0.3);
      b.r0 = r;
    }
    return kept;
  }

  /** True while a tap's drop is still drying. */
  get drying(): boolean {
    return this.balls.some((b) => b.dry > 0);
  }

  /**
   * Dries the tap drops by `seconds` of real time (not the capped frame step, so they
   * dry on time while the stage sleeps): the area shrinks evenly, then the drop is gone.
   */
  evaporate(seconds: number): void {
    for (const b of [...this.balls]) {
      if (!b.dry || b.held) continue;
      b.dry = Math.max(0, b.dry - seconds);
      b.r = b.r0 * Math.sqrt(b.dry / DRY_LIFE);
      if (b.r < 1.5) this.remove(b.id);
    }
  }

  /**
   * A save pouring into the drop: `n` droplets in one color leave (x0, y0) with a small
   * sideways kick, fly to (x1, y1) and evaporate there, about POUR_LIFE seconds later.
   */
  pour(x0: number, y0: number, x1: number, y1: number, lab: Lab, n = 6): void {
    const free = Math.min(n, this.capacity - this.balls.length);
    const len = Math.hypot(x1 - x0, y1 - y0) || 1;
    // Unit normal to the flight, for the arc.
    const nx = -(y1 - y0) / len;
    const ny = (x1 - x0) / len;
    for (let i = 0; i < free; i++) {
      const r = 5 + this.random() * 5;
      const off = (this.random() - 0.5) * 16;
      const b = this.push({ x: x0 + nx * off, y: y0 + ny * off, r, lab: [...lab], tx: x1, ty: y1 });
      const kick = (this.random() - 0.5) * 2 * Math.min(len, 400);
      b.vx = nx * kick;
      b.vy = ny * kick;
      b.life = POUR_LIFE * (0.9 + this.random() * 0.2);
      b.r0 = r;
    }
  }

  /** Merges and other big moments since the last call. */
  drain(): FieldEvent[] {
    const out = this.events;
    this.events = [];
    return out;
  }

  /** True while anything moves, evaporates, ripples or still has to merge. */
  get moving(): boolean {
    if (this.ripples.length || this.joins.length) return true;
    return this.balls.some(
      (b) =>
        b.life > 0 ||
        Math.abs(b.vx) + Math.abs(b.vy) > REST_VEL ||
        Math.abs(b.x - b.tx) + Math.abs(b.y - b.ty) > REST_POS,
    );
  }

  step(dt: number): void {
    for (const r of this.ripples) r.age += dt;
    while (this.ripples.length && this.ripples[0]!.age >= RIPPLE_LIFE) this.ripples.shift();
    this.carry += Math.min(dt, 0.1);
    while (this.carry >= SUBSTEP) {
      this.carry -= SUBSTEP;
      this.substep(SUBSTEP);
    }
  }

  /** Runs the simulation until it rests (or `maxSeconds` pass): the static tier's jump to the end. */
  settle(maxSeconds = 6): void {
    for (let t = 0; t < maxSeconds && this.moving; t += 0.1) this.step(0.1);
  }

  private push(init: Pick<Ball, 'x' | 'y' | 'r' | 'lab' | 'tx' | 'ty'> & Partial<Pick<Ball, 'faint'>>): Ball {
    const b: Ball = { id: this.nextId++, vx: 0, vy: 0, held: false, life: 0, r0: 0, dry: 0, faint: false, ...init };
    this.balls.push(b);
    return b;
  }

  /** Small deterministic generator so the field stays reproducible in tests. */
  private random(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 2 ** 32;
  }

  private substep(dt: number): void {
    const { balls } = this;
    const ax = new Float64Array(balls.length);
    const ay = new Float64Array(balls.length);

    balls.forEach((b, i) => {
      const [k, c] = b.held ? [HELD_K, HELD_C] : b.life ? [DROPLET_K, DROPLET_C] : [TARGET_K, TARGET_C];
      ax[i] = -k * (b.x - b.tx) - c * b.vx;
      ay[i] = -k * (b.y - b.ty) - c * b.vy;
    });

    const joined = (a: number, b: number): boolean =>
      this.joins.some(([p, q]) => (p === a && q === b) || (p === b && q === a));
    for (let i = 0; i < balls.length; i++) {
      const a = balls[i]!;
      if (a.held || a.life) continue;
      for (let j = i + 1; j < balls.length; j++) {
        const b = balls[j]!;
        if (b.held || b.life || joined(a.id, b.id)) continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 1e-3;
        const overlap = (a.r + b.r) * REPEL_GAP - d;
        if (overlap <= 0) continue;
        const f = REPEL_K * overlap;
        const wa = area(a);
        const wb = area(b);
        const sa = (f * wb) / (wa + wb);
        const sb = (f * wa) / (wa + wb);
        ax[i]! -= (dx / d) * sa;
        ay[i]! -= (dy / d) * sa;
        ax[j]! += (dx / d) * sb;
        ay[j]! += (dy / d) * sb;
      }
    }

    for (const [p, q] of this.joins) {
      const i = balls.findIndex((b) => b.id === p);
      const j = balls.findIndex((b) => b.id === q);
      const a = balls[i]!;
      const b = balls[j]!;
      const wa = area(a);
      const wb = area(b);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      ax[i]! += (dx * JOIN_K * wb) / (wa + wb);
      ay[i]! += (dy * JOIN_K * wb) / (wa + wb);
      ax[j]! -= (dx * JOIN_K * wa) / (wa + wb);
      ay[j]! -= (dy * JOIN_K * wa) / (wa + wb);
    }

    balls.forEach((b, i) => {
      b.vx += ax[i]! * dt;
      b.vy += ay[i]! * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.life) {
        b.life = Math.max(0, b.life - dt);
        // Full size for the flight, then it shrinks away as it falls back.
        b.r = b.r0 * Math.min(1, b.life / (DROPLET_LIFE * 0.55));
      }
    });
    for (let i = balls.length - 1; i >= 0; i--) {
      const b = balls[i]!;
      if (b.r0 && b.life === 0 && b.dry === 0) balls.splice(i, 1);
    }

    for (const [p, q] of [...this.joins]) {
      const a = this.get(p);
      const b = this.get(q);
      if (a && b && Math.hypot(b.x - a.x, b.y - a.y) < Math.max(a.r, b.r) * 0.5) this.merge(a, b);
    }
  }

  /** One pool from two: area (2D volume), momentum and target kept, colors mixed. */
  private merge(a: Ball, b: Ball): void {
    const [big, small] = a.r >= b.r ? [a, b] : [b, a];
    const wa = area(big);
    const wb = area(small);
    const w = wa + wb;
    big.x = (big.x * wa + small.x * wb) / w;
    big.y = (big.y * wa + small.y * wb) / w;
    big.vx = (big.vx * wa + small.vx * wb) / w;
    big.vy = (big.vy * wa + small.vy * wb) / w;
    big.tx = (big.tx * wa + small.tx * wb) / w;
    big.ty = (big.ty * wa + small.ty * wb) / w;
    big.r = Math.sqrt(w);
    if (big.dry && small.dry) {
      // Two tap drops: the fresher one's time left, at the joined size.
      big.dry = Math.max(big.dry, small.dry);
      big.r0 = big.r / Math.sqrt(big.dry / DRY_LIFE);
    }
    big.lab = mergeLab(big.lab, small.lab, wa, wb);
    this.remove(small.id);
    this.joins = this.joins.filter(([p, q]) => p !== big.id && q !== big.id);
    this.events.push({ type: 'merge', x: big.x, y: big.y, r: big.r, lab: big.lab });
  }
}

/**
 * A ball's stretch: direction times amount. Each ball rests as a slight oval of its own
 * (from its id), and stretches further along its motion, up to MAX_STRETCH.
 */
export function stretchOf(b: Pick<Ball, 'id' | 'vx' | 'vy'>): [number, number] {
  const ang = unit(b.id) * Math.PI;
  const rest = REST_STRETCH * (0.4 + 0.6 * unit(b.id, 1));
  let sx = Math.cos(ang) * rest;
  let sy = Math.sin(ang) * rest;
  const speed = Math.hypot(b.vx, b.vy);
  if (speed >= 1) {
    const s = Math.min(speed / STRETCH_SPEED, MAX_STRETCH);
    sx += (b.vx / speed) * s;
    sy += (b.vy / speed) * s;
  }
  const len = Math.hypot(sx, sy);
  return len > MAX_STRETCH ? [(sx / len) * MAX_STRETCH, (sy / len) * MAX_STRETCH] : [sx, sy];
}

export interface FieldSample {
  /** Blended signed distance in px: negative inside the liquid. */
  d: number;
  /** Gradient of `d` (points outward). */
  gx: number;
  gy: number;
  lab: Lab;
}

/** Signed distance from a ball stretched by `s` (see `stretchOf`), and its gradient. */
function ballSdf(b: Ball, s: [number, number], x: number, y: number): [number, number, number] {
  const qx = x - b.x;
  const qy = y - b.y;
  const amt = Math.hypot(s[0], s[1]);
  let px = qx;
  let py = qy;
  let ux = 0;
  let uy = 0;
  let shrink = 0;
  if (amt > 0) {
    ux = s[0] / amt;
    uy = s[1] / amt;
    shrink = 1 / (1 + amt) - 1;
    const along = qx * ux + qy * uy;
    px += ux * along * shrink;
    py += uy * along * shrink;
  }
  const len = Math.hypot(px, py) || 1e-6;
  let gx = px / len;
  let gy = py / len;
  const ga = gx * ux + gy * uy;
  gx += ux * ga * shrink;
  gy += uy * ga * shrink;
  return [len - b.r, gx, gy];
}

/**
 * The field at one point, the same math as the field shader: smooth-min of the balls'
 * distances (polynomial, radius `k`) and an OKLab mix weighted toward the nearest balls.
 */
export function sampleField(balls: readonly Ball[], x: number, y: number, k = BLEND): FieldSample {
  let d = 1e9;
  let gx = 0;
  let gy = 0;
  const colors: Lab[] = [];
  const weights: number[] = [];
  for (const b of balls) {
    const [di, gxi, gyi] = ballSdf(b, stretchOf(b), x, y);
    const h = Math.min(Math.max(0.5 + (0.5 * (d - di)) / k, 0), 1);
    d = d * (1 - h) + di * h - k * h * (1 - h);
    gx = gx * (1 - h) + gxi * h;
    gy = gy * (1 - h) + gyi * h;
    colors.push(b.lab);
    weights.push(Math.exp(-Math.min(Math.max(di, -80), 400) / (k * 0.5)));
  }
  return { d, gx, gy, lab: colors.length ? mixLab(colors, weights) : WATER };
}
