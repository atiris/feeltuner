import { dockPoint, type Insets, type Point, type Side } from './dock-math';

/** Pure geometry of the composer (plan 44): where Misty, the control drops and the arc of choices sit. */

/** Every drop's touch target, CSS px. */
export const TARGET = 44;
/** Least distance between the centres of two targets. */
export const GAP = 64;
/** Room between two choices on one arc, and between two arcs: a drop and its label. */
export const CHOICE_GAP = 84;
/** How far Misty glides from his corner toward the centre, and how much he shrinks. */
export const MISTY_PULL = 0.3;
export const MISTY_SCALE = 0.75;
/** Room kept below a choice for its label (two lines), and the label's width. */
const LABEL_ROOM = 28;
export const LABEL_W = 84;
const EDGE = TARGET / 2 + 4;
const MAX_ARCS = 5;
/** The arc of choices reaches this many degrees to each side of the centre's direction. */
const ARC_SPAN = 100;
const DEG = Math.PI / 180;

export interface ComposerLayout {
  misty: Point;
  mistyR: number;
  /** On an arc between Misty and his corner. */
  back: Point;
  cancel: Point;
  confirm: Point;
  /** On the free side, opposite the controls. */
  search: Point;
  /** The marked drop beside Misty, toward the centre. */
  marked: Point;
  /** Direction from Misty to the screen centre, radians. */
  aim: number;
}

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

const inside = (p: Point, r: Rect): boolean => p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom;
const at = (c: Point, radius: number, angle: number): Point => ({
  x: c.x + radius * Math.cos(angle),
  y: c.y + radius * Math.sin(angle),
});

const screenRect = (vw: number, vh: number, safe: Insets, below = 0): Rect => ({
  left: safe.left + EDGE,
  top: safe.top + EDGE,
  right: vw - safe.right - EDGE,
  bottom: vh - safe.bottom - EDGE - below,
});

/**
 * `n` points on a circle around `c`, `step` radians apart, centred on `aim` or turned
 * the least it takes to keep them all inside `rect`.
 */
function fitArc(c: Point, radius: number, n: number, aim: number, rect: Rect): Point[] {
  const step = 2 * Math.asin(Math.min(1, GAP / 2 / radius));
  const place = (turn: number): Point[] =>
    Array.from({ length: n }, (_, i) => at(c, radius, aim + turn + (i - (n - 1) / 2) * step));
  for (let d = 0; d <= 180; d++) {
    for (const turn of d ? [d * DEG, -d * DEG] : [0]) {
      const pts = place(turn);
      if (pts.every((p) => inside(p, rect))) return pts;
    }
  }
  return place(0);
}

export function composerLayout(side: Side, vw: number, vh: number, radius: number, safe: Insets): ComposerLayout {
  const home = dockPoint(side, vw, vh, radius, safe);
  const centre = { x: (safe.left + vw - safe.right) / 2, y: (safe.top + vh - safe.bottom) / 2 };
  const misty = { x: home.x + (centre.x - home.x) * MISTY_PULL, y: home.y + (centre.y - home.y) * MISTY_PULL };
  const mistyR = radius * MISTY_SCALE;
  const ring = Math.max(mistyR + TARGET / 2 + 20, GAP);
  const rect = screenRect(vw, vh, safe);
  const corner = { x: side === 'right' ? vw : 0, y: vh };
  const [back, cancel, confirm] = fitArc(misty, ring, 3, Math.atan2(corner.y - misty.y, corner.x - misty.x), rect) as [
    Point,
    Point,
    Point,
  ];
  const aim = Math.atan2(centre.y - misty.y, centre.x - misty.x);
  const marked = at(misty, ring, aim);
  // The free side: the spot on the ring farthest from the controls and the marked drop.
  const taken = [back, cancel, confirm, marked];
  let search = marked;
  let room = -1;
  for (let d = 0; d < 360; d++) {
    const p = at(misty, ring, d * DEG);
    const near = Math.min(...taken.map((q) => Math.hypot(p.x - q.x, p.y - q.y)));
    if (inside(p, rect) && near > room) [search, room] = [p, near];
  }
  return { misty, mistyR, back, cancel, confirm, search, marked, aim };
}

/** What a choice at `p` covers: its target and the label hanging below it. */
export function footprint(p: Point): Rect[] {
  const half = TARGET / 2;
  return [
    { left: p.x - half, top: p.y - half, right: p.x + half, bottom: p.y + half },
    { left: p.x - LABEL_W / 2, top: p.y + half, right: p.x + LABEL_W / 2, bottom: p.y + half + LABEL_ROOM },
  ];
}

const meets = (a: Rect, b: Rect): boolean => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
/** Whether two choices, labels included, run into each other. */
export const collide = (p: Point, q: Point): boolean => footprint(p).some((a) => footprint(q).some((b) => meets(a, b)));

/**
 * Resting spots of `n` choice drops (corrections included, at the ends): arcs around
 * Misty toward the centre, the nearest arc filled first from the middle out, each spot
 * clear of the screen edges, of every other target, and with its label clear of the
 * choices on the inner arcs.
 */
export function arcSlots(n: number, layout: ComposerLayout, vw: number, vh: number, safe: Insets): Point[] {
  const rect = screenRect(vw, vh, safe, LABEL_ROOM);
  const { misty, aim } = layout;
  const fixed = [layout.back, layout.cancel, layout.confirm, layout.search, layout.marked];
  const out: Point[] = [];
  const clear = (p: Point): boolean =>
    inside(p, rect) &&
    Math.hypot(p.x - misty.x, p.y - misty.y) >= layout.mistyR + GAP &&
    fixed.every((f) => Math.hypot(p.x - f.x, p.y - f.y) >= CHOICE_GAP) &&
    out.every((q) => !collide(p, q));
  const base = Math.hypot(layout.marked.x - misty.x, layout.marked.y - misty.y) + CHOICE_GAP;
  for (let k = 0; k < MAX_ARCS && out.length < n; k++) {
    const radius = base + k * CHOICE_GAP;
    // The run of free angles through `aim`, else the longest one, within the wide arc.
    const through = (r: [number, number]): boolean => r[0] <= 0 && r[1] >= 0;
    let best: [number, number] | null = null;
    let run: [number, number] | null = null;
    for (let d = -ARC_SPAN; d <= ARC_SPAN; d++) {
      if (clear(at(misty, radius, aim + d * DEG))) {
        run = run ? [run[0], d] : [d, d];
        const longer = !best || run[1] - run[0] > best[1] - best[0];
        if (!best || (through(run) && (through(best) || longer)) || (!through(best) && longer)) best = [...run];
      } else run = null;
    }
    if (!best) continue;
    const [lo, hi] = best;
    const mid = (lo + hi) / 2;
    const spread = (fit: number, step: number): Point[] =>
      Array.from({ length: fit }, (_, i) => at(misty, radius, aim + (mid + (i - (fit - 1) / 2) * step) * DEG));
    // Neighbours on one arc are a chord apart, wider where a label would hang onto the next drop.
    let step = (2 * Math.asin(Math.min(1, CHOICE_GAP / 2 / radius))) / DEG;
    let pts = spread(Math.min(n - out.length, Math.floor((hi - lo) / step) + 1), step);
    while (pts.some((p, i) => i > 0 && collide(pts[i - 1]!, p))) {
      step += 1;
      pts = spread(Math.min(n - out.length, Math.floor((hi - lo) / step) + 1), step);
    }
    out.push(...pts);
  }
  return out;
}
