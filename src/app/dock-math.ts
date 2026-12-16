/** Pure geometry of the dock: where the drop rests, where menu buds go, the kids face. */

import type { Look } from '../gfx/looks';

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
export const MENU_REACH = 224;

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

/** Stable pseudo-random value in [-1, 1) per bud index and channel. */
const jitter = (i: number, channel: number): number => {
  const s = Math.sin((i + 1) * 12.9898 + channel * 78.233) * 43758.5453;
  return (s - Math.floor(s)) * 2 - 1;
};

/**
 * Centers of `count` menu buds on two staggered quarter arcs around the drop (inner and
 * outer radius alternate: a zig-zag), each nudged by a small fixed per-index jitter so
 * the layout looks poured, not drawn. The arc runs from toward the screen's other side
 * up to straight up and always bends toward screen center; the left side mirrors the
 * right one exactly.
 */
export function budPositions(side: Side, count: number, center: Point, reach = MENU_REACH): Point[] {
  const inset = 0.1;
  return Array.from({ length: count }, (_, i) => {
    const t = count > 1 ? i / (count - 1) : 0.5;
    const a = Math.PI + inset + t * (Math.PI / 2 - 2 * inset) + jitter(i, 0) * 0.03;
    const r = reach * (i % 2 === 0 ? 0.85 : 1.15) + jitter(i, 1) * 6;
    const dx = Math.cos(a) * (side === 'left' ? -1 : 1);
    return { x: center.x + dx * r, y: center.y + Math.sin(a) * r };
  });
}

/** Least distance between two bud centers in the B and C menus, CSS px. */
export const BUD_SPACING = 64;
/** Smallest bud scale: a 46 px bud never shrinks under a 44 px target. */
const MIN_BUD_SCALE = 0.96;
/** Keeps bud centers this far from the screen edges. */
const BUD_EDGE = 32;

export interface Bud {
  at: Point;
  /** Unit direction a bud's label prefers. */
  dir: Point;
  /** Visual scale, at least MIN_BUD_SCALE. */
  scale: number;
  /** 0 = far (smaller, softer), 1 = near; the A and B menus keep everything near. */
  depth: number;
}

/**
 * The menu buds in each look: A a staggered zig-zag arc (`budPositions`), B a loose
 * cascade climbing the screen edge above the drop, C a scatter at different depths
 * around a wide curve. `scales` are A's own per-bud sizes.
 */
export function menuLayout(
  look: Look,
  side: Side,
  scales: readonly number[],
  center: Point,
  vw: number,
  vh: number,
  top = 0,
): Bud[] {
  const count = scales.length;
  const inward = side === 'right' ? -1 : 1;
  if (look === 'B') {
    // Columns of drops up the edge; a short screen starts a new column further inward.
    const first = center.y - 92;
    const perColumn = Math.max(1, Math.floor((first - top - BUD_EDGE) / (BUD_SPACING + 2)) + 1);
    return Array.from({ length: count }, (_, i) => {
      const col = Math.floor(i / perColumn);
      const row = i % perColumn;
      const zig = row % 2 === 0 ? -4 : 14;
      const at = {
        x: center.x + inward * (col * (BUD_SPACING + 12) + zig + jitter(i, 0) * 4),
        y: first - row * (BUD_SPACING + 2) + jitter(i, 1) * 2,
      };
      return { at, dir: { x: inward, y: 0 }, scale: scales[i]!, depth: 1 };
    });
  }
  if (look === 'C') {
    const pts = Array.from({ length: count }, (_, i) => {
      const t = count > 1 ? i / (count - 1) : 0.5;
      const a = Math.PI + 0.05 + t * (Math.PI / 2 - 0.1) + jitter(i, 0) * 0.12;
      const r = MENU_REACH * (0.8 + 0.45 * (jitter(i, 2) * 0.5 + 0.5));
      return {
        x: center.x + Math.cos(a) * r * -inward,
        y: center.y + Math.sin(a) * r,
      };
    });
    spreadApart(pts, BUD_SPACING, vw, vh, top);
    return pts.map((at, i) => {
      const depth = jitter(i, 3) * 0.5 + 0.5;
      const dx = at.x - center.x;
      const dy = at.y - center.y;
      const d = Math.hypot(dx, dy) || 1;
      return {
        at,
        dir: { x: dx / d, y: dy / d },
        scale: MIN_BUD_SCALE + 0.24 * depth,
        depth,
      };
    });
  }
  return budPositions(side, count, center).map((at, i) => {
    const dx = at.x - center.x;
    const dy = at.y - center.y;
    const d = Math.hypot(dx, dy) || 1;
    return { at, dir: { x: dx / d, y: dy / d }, scale: scales[i]!, depth: 1 };
  });
}

/** Pushes points apart until no two are closer than `min`, keeping them on screen. */
function spreadApart(pts: Point[], min: number, vw: number, vh: number, top: number): void {
  const keep = (p: Point): void => {
    p.x = Math.min(Math.max(p.x, BUD_EDGE), vw - BUD_EDGE);
    p.y = Math.min(Math.max(p.y, top + BUD_EDGE), vh - BUD_EDGE);
  };
  for (let round = 0; round < 60; round++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i]!;
        const b = pts[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        if (d >= min) continue;
        const push = (min - d) / 2 + 0.5;
        const ux = d > 1e-6 ? dx / d : 1;
        const uy = d > 1e-6 ? dy / d : 0;
        a.x -= ux * push;
        a.y -= uy * push;
        b.x += ux * push;
        b.y += uy * push;
        keep(a);
        keep(b);
        moved = true;
      }
    }
    if (!moved) return;
  }
}

/** A box by its center and size, CSS px. */
export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface MenuLabel {
  /** The bud the label names. */
  bud: Box;
  /** Unit direction from the drop to the bud: the label's preferred side. */
  dir: Point;
  w: number;
  h: number;
}

const LABEL_GAP = 6;
const SCREEN_MARGIN = 8;

/** Area two boxes share, counting the gap they should keep; 0 when apart. */
const overlap = (a: Box, b: Box): number =>
  Math.max(0, (a.w + b.w) / 2 + LABEL_GAP - Math.abs(a.x - b.x)) *
  Math.max(0, (a.h + b.h) / 2 + LABEL_GAP - Math.abs(a.y - b.y));

/**
 * Centers for the menu labels. Each label tries, in order: outward from the drop,
 * inward toward it, beside its bud, above or below it, further out; every spot is
 * pulled onto the screen and the first one clear of the obstacles (buds, the drop)
 * and of the labels placed before it wins, else the one that covers least. Long
 * words and narrow screens move a label instead of clipping or stacking it.
 */
export function placeLabels(labels: MenuLabel[], obstacles: Box[], vw: number, vh: number): Point[] {
  const placed: Box[] = [];
  const clamp = (v: number, size: number, max: number): number =>
    Math.min(Math.max(v, SCREEN_MARGIN + size / 2), max - SCREEN_MARGIN - size / 2);
  return labels.map(({ bud, dir, w, h }) => {
    const ax = bud.w / 2 + LABEL_GAP + w / 2;
    const ay = bud.h / 2 + LABEL_GAP + h / 2;
    const side = dir.x < 0 ? -1 : 1;
    const up = dir.y < 0 ? -1 : 1;
    const spots: Point[] = [
      { x: bud.x + dir.x * ax, y: bud.y + dir.y * ay },
      { x: bud.x - dir.x * ax, y: bud.y - dir.y * ay },
      { x: bud.x + side * ax, y: bud.y },
      { x: bud.x - side * ax, y: bud.y },
      { x: bud.x, y: bud.y + up * ay },
      { x: bud.x, y: bud.y - up * ay },
      // Crowded arc: further out, a step of one label height at a time.
      ...[1, 2, 3].map((k) => ({
        x: bud.x + dir.x * (ax + k * h),
        y: bud.y + dir.y * (ay + k * h),
      })),
      // Still crowded (narrow phone): slid along the arc, beside the bud, up or down.
      ...[1, 2, 3].flatMap((k) => [
        { x: bud.x + side * ax, y: bud.y + k * h },
        { x: bud.x + side * ax, y: bud.y - k * h },
        { x: bud.x - side * ax, y: bud.y + k * h },
        { x: bud.x - side * ax, y: bud.y - k * h },
      ]),
    ];
    let best: Box | null = null;
    let bestCost = Infinity;
    for (const p of spots) {
      const b = { x: clamp(p.x, w, vw), y: clamp(p.y, h, vh), w, h };
      const cost = [...obstacles, ...placed].reduce((s, o) => s + overlap(b, o), 0);
      if (cost < bestCost) [best, bestCost] = [b, cost];
      if (cost === 0) break;
    }
    placed.push(best!);
    return { x: best!.x, y: best!.y };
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
