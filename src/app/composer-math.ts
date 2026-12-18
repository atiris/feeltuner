import { BEAD, DOCK_MARGIN, type Insets, type Point } from './dock-math';

/** Pure geometry of the composer in the talk position (plan 52). */

/** Every drop's touch target, CSS px. */
export const TARGET = 56;
/** Least distance between the centres of two targets. */
export const GAP = 64;
/** A picker label's width; it hangs below its drop in up to two lines. */
export const LABEL_W = 84;
const LABEL_ROOM = 28;
/** Picker steps: across, a label and a little air; up, a target, its label and air. */
export const COL = 88;
export const ROW = 84;
/** The page column (`--page-w`, 48rem): the search bead keeps its margin to its right edge. */
const PAGE_W = 768;
/** The search bead's distance to the page column's right edge. */
const SEARCH_MARGIN = 16;
/** The widest the picker grows on a large screen. */
export const PICKER_W = 720;
/** Misty's speech bubble zone: three lines and its padding. */
export const BUBBLE_H = 70;
/** A record type bead's one-line label. */
export const KIND_LABEL_W = 62;
const KIND_LABEL = 18;
const KIND_TARGET = 44;
/** The marked drop's largest pool radius; its label hangs below that. */
export const MARKED_R = 36;
const EDGE = TARGET / 2 + 4;
const SEARCH_EDGE = SEARCH_MARGIN + BEAD / 2;
/** The fixed page header (its bead and the gap above it) the composer's controls start under. */
const HEADER = 60;
const AIR = 8;

export interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

export interface ComposerLayout {
  misty: Point;
  mistyR: number;
  /** Misty's bubble: centred on `x`, its bottom edge just above him. */
  bubble: { x: number; bottom: number; width: number };
  /** The quick mixer strip across the top, left of the search bead. */
  mixer: Rect;
  search: Point;
  /** The marked drop: the middle of the picker's first row. */
  marked: Point;
  /** The picker's rows, from the first (nearest Misty) up. */
  rows: number[];
  /** Centre and width of the picker. */
  picker: { x: number; width: number };
  /** The record type beads below Misty, in list order. */
  kinds: Point[];
  /** In one row under the record types. */
  back: Point;
  cancel: Point;
  confirm: Point;
}

/** `n` centres `step` apart around `x`. */
const across = (x: number, n: number, step: number): number[] =>
  Array.from({ length: n }, (_, i) => x + (i - (n - 1) / 2) * step);

/** How many drops of `step` fit across `width` with the edge room kept. */
const fit = (width: number, step: number): number => Math.max(1, Math.floor((width - 2 * EDGE) / step) + 1);

/**
 * The talk position, laid out from the bottom up: back, cancel and confirm on the y of
 * Misty's home row, the record types (`kinds` beads, in balanced rows) above them, Misty
 * above those, his bubble, then the feeling picker in rows up to the mixer strip and the
 * search bead at the top.
 */
export function composerLayout(vw: number, vh: number, radius: number, safe: Insets, kinds = 1): ComposerLayout {
  const left = safe.left;
  const right = vw - safe.right;
  const top = safe.top;
  const bottom = vh - safe.bottom;
  const cx = (left + right) / 2;
  const width = Math.min(right - left, PICKER_W);

  const row = bottom - DOCK_MARGIN - radius;
  const perRow = fit(right - left, GAP);
  const kindRows = Math.ceil(kinds / perRow);
  const inRow = Math.ceil(kinds / kindRows);
  const kindStep = KIND_TARGET + KIND_LABEL + AIR;
  const kindPoints: Point[] = [];
  for (let r = 0; r < kindRows; r++) {
    const y = row - (kindRows - r) * kindStep;
    const n = Math.min(inRow, kinds - kindPoints.length);
    kindPoints.push(...across(cx, n, GAP).map((x) => ({ x, y })));
  }
  const misty = { x: cx, y: row - kindRows * kindStep - KIND_TARGET / 2 - AIR - radius };

  const bubbleBottom = misty.y - radius - 6;
  const bubble = { x: cx, bottom: bubbleBottom, width: Math.min(width - 2 * AIR, 360) };

  const strip = top + HEADER + EDGE;
  const search = { x: cx + Math.min(right - left, PAGE_W) / 2 - SEARCH_EDGE, y: strip };
  const mixer = { left: cx - width / 2 + AIR, top: strip - TARGET / 2, right: search.x - TARGET / 2 - AIR, bottom: strip + TARGET / 2 };

  // The first row's label (the marked drop's at full strength) clears the bubble; the last row stays a gap below the strip.
  const rows: number[] = [];
  for (let y = bubbleBottom - BUBBLE_H - AIR / 2 - MARKED_R - 2 - LABEL_ROOM; y >= strip + GAP; y -= ROW) rows.push(y);

  return {
    misty,
    mistyR: radius,
    bubble,
    mixer,
    search,
    marked: { x: cx, y: rows[0] ?? bubbleBottom - BUBBLE_H },
    rows,
    picker: { x: cx, width },
    kinds: kindPoints,
    back: { x: cx - GAP, y: row },
    cancel: { x: cx, y: row },
    confirm: { x: cx + GAP, y: row },
  };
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

/** Spots beside the marked drop in the first row, nearest first, alternating sides. */
export function besideMarked(layout: ComposerLayout): Point[] {
  const { marked, picker } = layout;
  const out: Point[] = [];
  for (let k = 1; marked.x + k * COL <= picker.x + picker.width / 2 - EDGE; k++)
    out.push({ x: marked.x - k * COL, y: marked.y }, { x: marked.x + k * COL, y: marked.y });
  return out;
}

/** How many choices the picker holds: every row, or all but the first while a drop is marked. */
export function pickerRoom(layout: ComposerLayout, marked: boolean): number {
  return (layout.rows.length - (marked ? 1 : 0)) * fit(layout.picker.width, COL);
}

/**
 * Resting spots of `n` choices (at most `pickerRoom`): rows from the first up (the first
 * left to the marked drop and its corrections while one is marked), full rows of
 * `fit` columns, the last row centred.
 */
export function pickerSlots(layout: ComposerLayout, n: number, marked: boolean): Point[] {
  const cols = fit(layout.picker.width, COL);
  const out: Point[] = [];
  for (const y of layout.rows.slice(marked ? 1 : 0)) {
    const k = Math.min(cols, n - out.length);
    if (k <= 0) break;
    out.push(...across(layout.picker.x, k, COL).map((x) => ({ x, y })));
  }
  return out;
}
