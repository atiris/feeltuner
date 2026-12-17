/**
 * Spring model of the drop body: squash on press, jelly wobble after release, lean
 * toward a nearby mouse pointer and idle breathing. Pure and deterministic: the
 * renderer feeds it time steps and reads `shape()`.
 */

export interface SpringState {
  x: number;
  v: number;
}

/** One semi-implicit Euler step of a unit-mass damped spring toward `target`. */
export function stepSpring(s: SpringState, target: number, k: number, c: number, dt: number): void {
  s.v += (-k * (s.x - target) - c * s.v) * dt;
  s.x += s.v * dt;
}

export interface BodyParams {
  /** Angular frequency of the jelly wobble, rad/s. */
  omega: number;
  /** 0 = stiff and calm, 1 = very jelly. */
  wobble: number;
  /** 0 = slow calm breathing, 1 = fast aroused breathing. */
  arousal: number;
  /** How far past its edge the drop feels a mouse pointer, CSS px. */
  leanRange: number;
  /** Largest lean of the apex, in drop radii. */
  leanMax: number;
}

export const BODY_DEFAULTS: BodyParams = {
  omega: 26,
  wobble: 0.6,
  arousal: 0.3,
  leanRange: 160,
  leanMax: 0.1,
};

/** Squash depth while pressed (fraction of height). */
const PRESS_SQUASH = 0.14;
const BREATH_AMPLITUDE = 0.016;
const SUBSTEP = 1 / 240;
const REST_EPS = 1e-4;

export interface BodyShape {
  /** Horizontal and vertical scale of the drop. */
  sx: number;
  sy: number;
  /** Apex offset toward the pointer, in drop radii (y up). */
  leanX: number;
  leanY: number;
}

export const breathPeriod = (arousal: number): number => 5.5 - 3.7 * clamp01(arousal);

/** Damping ratio from the wobble setting: 0 -> 0.6 (barely bounces), 1 -> 0.08. */
export const dampingRatio = (wobble: number): number => 0.6 - 0.52 * clamp01(wobble);

export class DropBody {
  params: BodyParams;
  private squash: SpringState = { x: 0, v: 0 };
  private leanX: SpringState = { x: 0, v: 0 };
  private leanY: SpringState = { x: 0, v: 0 };
  private leanTarget = { x: 0, y: 0 };
  private pressed = false;
  private phase = 0;
  private carry = 0;

  constructor(params: Partial<BodyParams> = {}) {
    this.params = { ...BODY_DEFAULTS, ...params };
  }

  press(): void {
    this.pressed = true;
  }

  release(): void {
    this.pressed = false;
  }

  get isPressed(): boolean {
    return this.pressed;
  }

  /**
   * Pointer relative to the drop center in CSS px (y up). Only a mouse leans the drop:
   * a finger hovering is not a thing, and touch must not tug at the drop.
   */
  setPointer(dx: number, dy: number, radius: number, mouse: boolean): void {
    const dist = Math.hypot(dx, dy);
    const edge = dist - radius;
    const { leanRange, leanMax } = this.params;
    if (!mouse || dist < 1e-6 || edge > leanRange) {
      this.clearPointer();
      return;
    }
    const t = edge <= 0 ? Math.min(1, dist / (radius * 0.85)) : 1 - edge / leanRange;
    const strength = t * t * (3 - 2 * t);
    this.leanTarget.x = (dx / dist) * leanMax * strength;
    this.leanTarget.y = (dy / dist) * leanMax * strength;
  }

  clearPointer(): void {
    this.leanTarget.x = 0;
    this.leanTarget.y = 0;
  }

  step(dt: number): void {
    const { omega } = this.params;
    const k = omega * omega;
    const c = 2 * dampingRatio(this.params.wobble) * omega;
    // The lean follows more softly than the squash so the drop feels heavy, not twitchy.
    const kl = k * 0.7;
    const cl = 2 * (this.leanTarget.x || this.leanTarget.y ? 0.8 : 0.48) * Math.sqrt(kl);
    this.carry += Math.min(dt, 0.1);
    while (this.carry >= SUBSTEP) {
      this.carry -= SUBSTEP;
      stepSpring(this.squash, this.pressed ? PRESS_SQUASH : 0, k, c, SUBSTEP);
      stepSpring(this.leanX, this.leanTarget.x, kl, cl, SUBSTEP);
      stepSpring(this.leanY, this.leanTarget.y, kl, cl, SUBSTEP);
    }
    this.phase = (this.phase + (2 * Math.PI * dt) / breathPeriod(this.params.arousal)) % (2 * Math.PI);
  }

  /** True while a spring still moves; breathing alone does not count. */
  get moving(): boolean {
    const target = this.pressed ? PRESS_SQUASH : 0;
    return (
      Math.abs(this.squash.x - target) > REST_EPS ||
      Math.abs(this.squash.v) > REST_EPS * 10 ||
      Math.abs(this.leanX.x - this.leanTarget.x) > REST_EPS ||
      Math.abs(this.leanY.x - this.leanTarget.y) > REST_EPS ||
      Math.abs(this.leanX.v) + Math.abs(this.leanY.v) > REST_EPS * 10
    );
  }

  shape(): BodyShape {
    const breath = Math.sin(this.phase) * BREATH_AMPLITUDE;
    // Squash keeps the area roughly constant: flatter means wider.
    const sy = (1 - this.squash.x) * (1 + breath);
    const sx = (1 + this.squash.x * 0.85) * (1 + breath * 0.4);
    return { sx, sy, leanX: this.leanX.x, leanY: this.leanY.x };
  }
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}
