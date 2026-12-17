import { describe, expect, it } from 'vitest';
import {
  besideMarked,
  BUBBLE_H,
  collide,
  composerLayout,
  GAP,
  PICKER_W,
  pickerRoom,
  pickerSlots,
  TARGET,
} from './composer-math';
import { dockPoint, type Point } from './dock-math';

const SAFE = { top: 0, right: 0, bottom: 0, left: 0 };
const RADIUS = 50;
const SCREENS: [number, number][] = [
  [360, 740],
  [390, 844],
  [1440, 900],
];
/** The record types plan 53 brings. */
const KINDS = 6;

describe.each(SCREENS)('composer layout at %ix%i', (vw, vh) => {
  const layout = composerLayout(vw, vh, RADIUS, SAFE, KINDS);
  const free = pickerSlots(layout, pickerRoom(layout, false), false);
  const beside = besideMarked(layout).slice(0, 2);
  const below = pickerSlots(layout, pickerRoom(layout, true), true);
  const fixed: Point[] = [layout.search, ...layout.kinds, layout.back, layout.cancel, layout.confirm];

  it('puts Misty centred, full size, and the action row on his home row', () => {
    expect(layout.misty.x).toBe(vw / 2);
    expect(layout.mistyR).toBe(RADIUS);
    const home = dockPoint(vw, vh, RADIUS, SAFE);
    for (const p of [layout.back, layout.cancel, layout.confirm]) expect(p.y).toBe(home.y);
    for (const p of fixed) expect(p.y).toBeLessThanOrEqual(home.y);
  });

  it('keeps the search bead 16 px from the page column edge', () => {
    expect(layout.search.x + 24).toBe(vw / 2 + Math.min(vw, 768) / 2 - 16);
  });

  it('holds the fullest marked layer and the start ring', () => {
    // Eight children and two corrections beside the marked drop; ten families with nothing marked.
    // A 360x740 phone loses a row to the page header: it holds half of them.
    expect(below.length).toBeGreaterThanOrEqual(vh < 800 ? 4 : 8);
    expect(besideMarked(layout).length).toBeGreaterThanOrEqual(2);
    expect(free.length).toBeGreaterThanOrEqual(vh < 800 ? 8 : 10);
    expect(layout.kinds).toHaveLength(KINDS);
  });

  it('keeps every target on screen', () => {
    for (const p of [...free, ...below, layout.marked, ...beside, ...fixed]) {
      expect(p.x - TARGET / 2).toBeGreaterThanOrEqual(0);
      expect(p.x + TARGET / 2).toBeLessThanOrEqual(vw);
      expect(p.y - TARGET / 2).toBeGreaterThanOrEqual(0);
      expect(p.y + TARGET / 2).toBeLessThanOrEqual(vh);
    }
  });

  it.each([
    ['nothing marked', () => free],
    ['a drop marked', () => [layout.marked, ...beside, ...below]],
  ])('keeps targets 64 px apart and labels clear with %s', (_, picked) => {
    const shown = picked();
    const all = [...shown, ...fixed];
    all.forEach((a, i) => {
      for (const b of all.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(GAP - 0.01);
    });
    shown.forEach((a, i) => {
      for (const b of shown.slice(i + 1)) expect(collide(a, b)).toBe(false);
    });
  });

  it('stacks mixer, picker, bubble, Misty, types and controls from the top', () => {
    const { misty, bubble, mixer, rows, kinds, cancel } = layout;
    expect(mixer.bottom).toBeLessThan(rows.at(-1)! - TARGET / 2);
    expect(rows[0]! + TARGET / 2).toBeLessThan(bubble.bottom - BUBBLE_H);
    expect(bubble.bottom).toBeLessThan(misty.y - layout.mistyR);
    expect(kinds[0]!.y - TARGET / 2).toBeGreaterThan(misty.y + layout.mistyR);
    expect(cancel.y).toBeGreaterThan(kinds.at(-1)!.y);
    expect(layout.back.x).toBeLessThan(cancel.x);
    expect(cancel.x).toBeLessThan(layout.confirm.x);
  });

  it('keeps the picker at most 720 px wide, centred', () => {
    for (const p of free) expect(Math.abs(p.x - vw / 2)).toBeLessThanOrEqual(PICKER_W / 2);
  });
});
