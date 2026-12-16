import { describe, expect, it } from 'vitest';
import { arcSlots, collide, composerLayout, GAP, MISTY_PULL, MISTY_SCALE, TARGET } from './composer-math';
import { dockPoint, type Point, type Side } from './dock-math';

const SAFE = { top: 0, right: 0, bottom: 0, left: 0 };
const RADIUS = 50;
const SCREENS: [number, number][] = [
  [360, 640],
  [390, 844],
  [1440, 900],
];
/** The start ring (10) with two corrections: the most drops a layer shows. */
const MOST = 12;

describe.each(SCREENS)('composer layout at %ix%i', (vw, vh) => {
  describe.each(['left', 'right'] as Side[])('%s hand', (side) => {
    const layout = composerLayout(side, vw, vh, RADIUS, SAFE);
    const slots = arcSlots(MOST, layout, vw, vh, SAFE);
    const targets: Point[] = [layout.back, layout.cancel, layout.confirm, layout.search, layout.marked, ...slots];

    it('glides Misty part of the way to the centre and shrinks him', () => {
      const home = dockPoint(side, vw, vh, RADIUS, SAFE);
      expect(layout.misty.x).toBeCloseTo(home.x + (vw / 2 - home.x) * MISTY_PULL);
      expect(layout.misty.y).toBeCloseTo(home.y + (vh / 2 - home.y) * MISTY_PULL);
      expect(layout.mistyR).toBe(RADIUS * MISTY_SCALE);
    });

    it('fits every drop of the fullest layer', () => {
      expect(slots).toHaveLength(MOST);
    });

    it('keeps every target on screen', () => {
      for (const p of targets) {
        expect(p.x - TARGET / 2).toBeGreaterThanOrEqual(0);
        expect(p.x + TARGET / 2).toBeLessThanOrEqual(vw);
        expect(p.y - TARGET / 2).toBeGreaterThanOrEqual(0);
        expect(p.y + TARGET / 2).toBeLessThanOrEqual(vh);
      }
    });

    it('keeps targets 64 px apart and clear of Misty', () => {
      targets.forEach((a, i) => {
        expect(Math.hypot(a.x - layout.misty.x, a.y - layout.misty.y)).toBeGreaterThanOrEqual(layout.mistyR + TARGET / 2);
        for (const b of targets.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(GAP - 0.01);
      });
    });

    it('keeps every label clear of the other choices', () => {
      slots.forEach((a, i) => {
        for (const b of slots.slice(i + 1)) expect(collide(a, b)).toBe(false);
      });
    });

    it('puts the controls toward the corner and the choices toward the centre', () => {
      const towardCorner = (p: Point): number => (side === 'right' ? p.x - layout.misty.x : layout.misty.x - p.x) + (p.y - layout.misty.y);
      expect(towardCorner(layout.cancel)).toBeGreaterThan(0);
      expect(towardCorner(slots[0]!)).toBeLessThan(0);
    });
  });
});
