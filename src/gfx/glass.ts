/**
 * Water on the glass in front of the backdrop: droplets of many sizes (most tiny, a few
 * large) that mostly rest. Each keeps its own random timer; when it fires the drop swells
 * a little and slides a short way down with a slight wobble, swallowing any drop it
 * meets. A drop that was swallowed or left the view condenses again elsewhere, small.
 * No shared period, no streaks. Pure and deterministic; CSS px, y down, times in seconds
 * on the caller's clock.
 */

import { inContact } from './field';

export interface GlassDrop {
  x: number;
  y: number;
  r: number;
  /** The outline's own small irregularities, 0..1. */
  seed: number;
  state: 'rest' | 'swell' | 'slide' | 'condense';
  /** The radius a swelling or condensing drop grows toward. */
  grow: number;
  /** Rest: when the next slide starts. */
  next: number;
  /** Slide: start time, start point, length and duration. */
  t0: number;
  x0: number;
  y0: number;
  dist: number;
  dur: number;
  /** Down speed in px/s (drawn as a slight stretch). */
  vy: number;
}

/** Most drops the glass holds (the `high` tier); `low` shows half. */
export const MAX_GLASS = 40;
/** Seconds between two slides anywhere on the glass, on average. */
export const SLIDE_EVERY = 4.5;
const R_MIN = 1.6;
const R_MAX = 15;
/** Seconds a drop takes to swell before it slides. */
const SWELL_S = 0.7;
/** Seconds a new drop takes to condense. */
const CONDENSE_S = 2.5;
/** Most a sliding drop is drawn out. */
const MAX_STRETCH = 0.3;

export class Glass {
  readonly drops: GlassDrop[] = [];
  private w = 0;
  private h = 0;
  private count = MAX_GLASS;
  private seed: number;

  constructor(seed = 7) {
    this.seed = seed >>> 0 || 1;
  }

  /** How many drops to keep (at most MAX_GLASS). */
  setCount(n: number, t: number): void {
    this.count = Math.max(0, Math.min(MAX_GLASS, Math.round(n)));
    if (this.w) this.fill(t, false);
  }

  /**
   * Fits the glass to a viewport of w x h: the first call lays out resting drops, later
   * ones move them with the viewport's proportions.
   */
  fit(w: number, h: number, t: number): void {
    if (w <= 0 || h <= 0) return;
    if (this.w && (w !== this.w || h !== this.h)) {
      for (const d of this.drops) {
        d.x *= w / this.w;
        d.x0 *= w / this.w;
        d.y *= h / this.h;
        d.y0 *= h / this.h;
      }
    }
    const first = !this.w;
    this.w = w;
    this.h = h;
    this.fill(t, first);
  }

  /** True while any drop swells, slides or condenses. */
  get active(): boolean {
    return this.drops.some((d) => d.state !== 'rest');
  }

  /** Seconds from `t` until the next resting drop starts to slide. */
  nextIn(t: number): number {
    let next = Infinity;
    for (const d of this.drops) if (d.state === 'rest') next = Math.min(next, d.next);
    return Math.max(0, next - t);
  }

  /** Advances every drop to time `t`; `dt` is the frame's (capped) step for the motion. */
  step(t: number, dt: number): void {
    const k = Math.min(dt, 0.1);
    for (const d of this.drops) {
      switch (d.state) {
        case 'rest':
          if (t >= d.next) {
            d.state = 'swell';
            d.grow = Math.min(d.r * 1.18, R_MAX * 1.3);
          }
          break;
        case 'condense':
        case 'swell': {
          const span = d.state === 'swell' ? SWELL_S : CONDENSE_S;
          d.r = Math.min(d.grow, d.r + (d.grow / span) * k);
          if (d.r < d.grow) break;
          if (d.state === 'condense') this.rest(d, t);
          else this.startSlide(d, t);
          break;
        }
        case 'slide':
          this.slide(d, t, k);
          break;
      }
    }
  }

  private startSlide(d: GlassDrop, t: number): void {
    d.state = 'slide';
    d.t0 = t;
    d.x0 = d.x;
    d.y0 = d.y;
    // Heavier drops run further and faster.
    d.dist = d.r * (2 + this.random() * 5);
    d.dur = 0.8 + this.random() * 1.2 + d.r * 0.04;
    d.vy = 0;
  }

  private slide(d: GlassDrop, t: number, k: number): void {
    const u = Math.min((t - d.t0) / d.dur, 1);
    // Eases in and comes to rest softly: water sticks again.
    const s = u * u * (3 - 2 * u);
    const y = d.y0 + d.dist * s;
    d.vy = k > 0 ? Math.max(0, (y - d.y) / k) : 0;
    d.y = y;
    d.x = d.x0 + Math.sin((t - d.t0) * 7 + d.seed * 6.3) * d.r * 0.12 * (1 - u);
    for (const o of this.drops) {
      if (o === d || o.state === 'condense') continue;
      if (inContact(Math.hypot(o.x - d.x, o.y - d.y), o.r, d.r)) {
        // Swallows the other: area adds up, and the extra weight carries it a bit further.
        d.r = Math.min(Math.hypot(d.r, o.r), R_MAX * 1.6);
        d.dist += o.r * 1.5;
        d.dur += 0.3;
        this.respawn(o);
      }
    }
    if (d.y - d.r > this.h) return this.respawn(d);
    if (u >= 1) {
      d.vy = 0;
      this.rest(d, t);
    }
  }

  private rest(d: GlassDrop, t: number): void {
    d.state = 'rest';
    // Each drop on its own exponential timer: together about one slide per SLIDE_EVERY.
    d.next = t - Math.log(1 - this.random()) * SLIDE_EVERY * Math.max(this.count, 1);
  }

  /** Moves a drop to a free spot where it condenses again. */
  private respawn(d: GlassDrop): void {
    const at = this.freeSpot(this.size());
    Object.assign(d, { x: at.x, y: at.y, x0: at.x, y0: at.y, r: 0, grow: at.r, vy: 0, state: 'condense' });
    d.seed = this.random();
  }

  /** Adds or removes drops to match `count`; at first layout they start resting. */
  private fill(t: number, resting: boolean): void {
    while (this.drops.length > this.count) this.drops.pop();
    while (this.drops.length < this.count) {
      const r = this.size();
      const at = this.freeSpot(r);
      const d: GlassDrop = {
        x: at.x,
        y: at.y,
        r: resting ? r : 0,
        seed: this.random(),
        state: resting ? 'rest' : 'condense',
        grow: r,
        next: 0,
        t0: 0,
        x0: at.x,
        y0: at.y,
        dist: 0,
        dur: 1,
        vy: 0,
      };
      this.drops.push(d);
      if (resting) this.rest(d, t);
    }
  }

  /** Many tiny, few large. */
  private size(): number {
    const u = this.random();
    return R_MIN + (R_MAX - R_MIN) * u * u * u;
  }

  /** A random spot that does not touch another drop (a few tries, then any). */
  private freeSpot(r: number): { x: number; y: number; r: number } {
    let at = { x: 0, y: 0, r };
    for (let i = 0; i < 8; i++) {
      at = { x: this.random() * this.w, y: this.random() * this.h, r };
      if (this.drops.every((o) => Math.hypot(o.x - at.x, o.y - at.y) > (o.r + r) * 1.6)) break;
    }
    return at;
  }

  private random(): number {
    this.seed = (this.seed * 1664525 + 1013904223) >>> 0;
    return this.seed / 2 ** 32;
  }
}

/** A sliding drop's vertical stretch, 0 at rest. */
export const glassStretch = (d: Pick<GlassDrop, 'vy'>): number => Math.min(d.vy / 160, MAX_STRETCH);
