import type { Point } from './dock-math';

export interface Area {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Radius of a family pool at full likelihood. */
export const FAMILY_R_MAX = 50;
/** A family below this share of the leader drains away. */
export const DRAIN_BELOW = 0.12;
export const MIN_POOL_R = 16;

/** Pool radius for a family's share of the weight relative to the leading family; 0 = drain. */
export function familyRadius(share: number, leader: number, max = FAMILY_R_MAX): number {
  const ratio = leader > 0 ? share / leader : 0;
  if (ratio < DRAIN_BELOW) return 0;
  return Math.max(MIN_POOL_R, max * Math.sqrt(ratio));
}

/**
 * The largest pool radius that still leaves each grid cell room for its label and
 * keeps neighbours from melting together on a small screen.
 */
export function poolMax(n: number, area: Area): number {
  const cols = Math.min(3, n);
  const rows = Math.ceil(n / cols);
  return Math.min(FAMILY_R_MAX, (area.width / cols) * 0.36, (area.height / rows) * 0.32);
}

/** Radius of a result drop by its strength 1..5; three at the top still fit a phone. */
export const intensityRadius = (intensity: number): number => 20 + 7 * intensity;

/** Resting spot of the i-th of `n` family pools: a loose grid filling the area. */
export function pourSlot(i: number, n: number, area: Area): Point {
  const cols = Math.min(3, n);
  const rows = Math.ceil(n / cols);
  const col = i % cols;
  const row = Math.floor(i / cols);
  return {
    x: area.left + (area.width * (col + 0.5)) / cols,
    y: area.top + (area.height * (row + 0.5)) / rows,
  };
}

/** Resting spots of `n` (1-3) result or comparison drops in one row. */
export function rowSlot(i: number, n: number, area: Area): Point {
  return {
    x: area.left + (area.width * (i + 0.5)) / n,
    y: area.top + area.height * 0.5,
  };
}

/** Where a drained pool flows: off the nearest side edge of the viewport. */
export function edgeTarget(p: Point, viewportWidth: number, margin = 80): Point {
  return { x: p.x < viewportWidth / 2 ? -margin : viewportWidth + margin, y: p.y };
}
