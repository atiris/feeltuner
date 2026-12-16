/** Degrees of tilt from the reference pose that give the full effect (1). */
export const TILT_RANGE = 30;
/** Seconds the reference pose takes to follow the phone: holding it at any angle becomes neutral. */
export const RECENTRE_S = 4;
/** Seconds the shown vector takes to follow its target: the damping. */
export const DAMP_S = 0.18;
/** The pointer gives this share of the full effect on a desktop. */
export const POINTER_SHARE = 0.3;
/** A change of the vector below this is no movement (nothing is redrawn for it). */
export const TILT_EPS = 0.002;

export interface TiltState {
  /** The shown vector in [-1, 1]^2: right and down are positive. */
  x: number;
  y: number;
  /** The pose the vector is relative to (beta, gamma in degrees); null until the first reading. */
  refB: number | null;
  refG: number | null;
}

export const newTilt = (): TiltState => ({ x: 0, y: 0, refB: null, refG: null });

const clamp1 = (v: number): number => Math.max(-1, Math.min(1, v));
const follow = (from: number, to: number, dt: number, tau: number): number => from + (to - from) * (1 - Math.exp(-dt / tau));

/** Moves the vector `dt` seconds toward the phone's pose (beta, gamma), the reference following slowly. */
export function stepOrientation(s: TiltState, beta: number, gamma: number, dt: number): void {
  s.refB ??= beta;
  s.refG ??= gamma;
  s.refB = follow(s.refB, beta, dt, RECENTRE_S);
  s.refG = follow(s.refG, gamma, dt, RECENTRE_S);
  s.x = follow(s.x, clamp1((gamma - s.refG) / TILT_RANGE), dt, DAMP_S);
  s.y = follow(s.y, clamp1((beta - s.refB) / TILT_RANGE), dt, DAMP_S);
}

/** Moves the vector `dt` seconds toward a pointer at (px, py) in a w x h viewport. */
export function stepPointer(s: TiltState, px: number, py: number, w: number, h: number, dt: number): void {
  s.x = follow(s.x, clamp1((px / w - 0.5) * 2) * POINTER_SHARE, dt, DAMP_S);
  s.y = follow(s.y, clamp1((py / h - 0.5) * 2) * POINTER_SHARE, dt, DAMP_S);
}
