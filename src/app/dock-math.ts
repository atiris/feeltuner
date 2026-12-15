/** Pure geometry of the dock: where the drop rests, where menu buds go, the kids face. */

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
/** Distance from the drop center to the menu buds, CSS px. */
export const MENU_REACH = 170;

/** Resting center of the drop: the bottom corner of the hand's side, above the safe area. */
export function dockPoint(side: Side, vw: number, vh: number, radius: number, safe: Insets): Point {
  return {
    x: side === 'right' ? vw - safe.right - DOCK_MARGIN - radius : safe.left + DOCK_MARGIN + radius,
    y: vh - safe.bottom - DOCK_MARGIN - radius,
  };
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

/**
 * Centers of `count` menu buds on a quarter arc around the drop, from straight toward
 * the screen's other side up to straight up: the arc always bends toward screen center.
 */
export function budPositions(side: Side, count: number, center: Point, reach = MENU_REACH): Point[] {
  return Array.from({ length: count }, (_, i) => {
    const a = Math.PI + (count > 1 ? i / (count - 1) : 0) * (Math.PI / 2);
    const dx = Math.cos(a) * (side === 'left' ? -1 : 1);
    return { x: center.x + dx * reach, y: center.y + Math.sin(a) * reach };
  });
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
