/** Pure geometry of the dock: where the drop rests, the kids face. */

export type Side = 'left' | 'right';

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export interface Point {
  x: number;
  y: number;
}

/** Gap between the docked drop and the screen edge, CSS px. */
export const DOCK_MARGIN = 16;
/** A release this many seconds ahead along its velocity decides the side (a flick). */
export const FLICK_SECONDS = 0.15;

/** Resting center of the drop: the bottom corner of the hand's side, above the safe area. */
export function dockPoint(side: Side, vw: number, vh: number, radius: number, safe: Insets): Point {
  return {
    x: side === 'right' ? vw - safe.right - DOCK_MARGIN - radius : safe.left + DOCK_MARGIN + radius,
    y: vh - safe.bottom - DOCK_MARGIN - radius,
  };
}

/**
 * The home corner a drop released at (x, y) on a vw x vh screen settles in: about the
 * outer quarter of the width and the lower third, generous by the drop's radius; null
 * anywhere else.
 */
export function homeZone(x: number, y: number, vw: number, vh: number, radius: number): Side | null {
  if (y + radius < (vh * 2) / 3) return null;
  if (x - radius < vw / 4) return 'left';
  if (x + radius > (vw * 3) / 4) return 'right';
  return null;
}

/** Which side a released drop docks on: past the middle, flick velocity (px/s) included. */
export function sideAfterRelease(x: number, vx: number, vw: number): Side {
  return x + vx * FLICK_SECONDS > vw / 2 ? 'right' : 'left';
}

/** Keeps a dragged drop fully on screen. */
export function clampToScreen(p: Point, vw: number, vh: number, radius: number): Point {
  return {
    x: Math.min(Math.max(p.x, radius), Math.max(vw - radius, radius)),
    y: Math.min(Math.max(p.y, radius), Math.max(vh - radius, radius)),
  };
}

/** How far a flung or sprung drop may stretch past `clampToScreen`, CSS px. */
export const OVERSHOOT = 12;

/**
 * A soft rubber band at the screen edges: inside the `clampToScreen` box nothing changes,
 * beyond it the excess e becomes limit * (1 - exp(-e / limit)), so the drop slows into
 * the edge and never gets `limit` px past it.
 */
export function rubberBand(p: Point, vw: number, vh: number, radius: number, limit = OVERSHOOT): Point {
  const box = clampToScreen(p, vw, vh, radius);
  const soft = (v: number, edge: number): number => {
    const e = v - edge;
    return edge + Math.sign(e) * limit * (1 - Math.exp(-Math.abs(e) / limit));
  };
  return { x: soft(p.x, box.x), y: soft(p.y, box.y) };
}

/** Offset of the pupils toward a pointer, at most `max` px from rest. */
export function eyeOffset(dx: number, dy: number, max: number): Point {
  const d = Math.hypot(dx, dy);
  if (d < 1e-6) return { x: 0, y: 0 };
  const k = Math.min(1, d / 120) * max;
  return { x: (dx / d) * k, y: (dy / d) * k };
}

/** SVG path of the kids-face mouth for a valence from -1 (frown) to 1 (smile). */
export function mouthPath(valence: number): string {
  const v = Math.min(1, Math.max(-1, valence));
  return `M -9 3 Q 0 ${(3 + v * 9).toFixed(2)} 9 3`;
}
