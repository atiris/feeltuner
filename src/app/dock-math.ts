/** Pure geometry of the dock: where the drop rests, the beads beside him, the kids face. */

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

/** Gap between the docked drop and the screen bottom, CSS px. */
export const DOCK_MARGIN = 16;

/** Resting center of the drop: horizontally centred at the bottom, above the safe area. */
export function dockPoint(vw: number, vh: number, radius: number, safe: Insets): Point {
  return {
    x: (safe.left + vw - safe.right) / 2,
    y: vh - safe.bottom - DOCK_MARGIN - radius,
  };
}

/** A bead's touch target, CSS px (`--bead`). */
export const BEAD = 48;
/** Distance between two bead centres in the row. */
export const BEAD_GAP = 60;
/** Clear room between Misty's edge and the nearest bead's edge. */
const BEAD_ROOM = 16;
/** Least room between a bead's edge and the screen edge. */
const BEAD_EDGE = 12;

export interface Beads {
  search: Point;
  filter: Point;
  help: Point;
  menu: Point;
}

/**
 * The four glass beads in Misty's row, mirrored around him: search, filter | Misty | help,
 * menu. On a narrow screen the pairs slide in toward him, both sides alike, rather than
 * off the edge.
 */
export function beadPoints(dock: Point, radius: number, vw: number, safe: Insets): Beads {
  const reach = (safe.left + vw - safe.right) / 2 - BEAD_EDGE - BEAD / 2;
  const near = Math.min(radius + BEAD_ROOM + BEAD / 2, reach - BEAD_GAP);
  const at = (dx: number): Point => ({ x: dock.x + dx, y: dock.y });
  return {
    search: at(-near - BEAD_GAP),
    filter: at(-near),
    help: at(near),
    menu: at(near + BEAD_GAP),
  };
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
