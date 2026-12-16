import { describe, expect, it } from 'vitest';
import { arcSlots, collide, composerLayout, GAP, MISTY_PULL, MISTY_SCALE, TARGET } from './composer-math';
import { dockPoint, type Point } from './dock-math';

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
  {
    const layout = composerLayout(vw, vh, RADIUS, SAFE);
    const slots = arcSlots(MOST, layout, vw, vh, SAFE);
    const targets: Point[] = [layout.back, layout.cancel, layout.confirm, layout.search, layout.marked, ...slots];

    it('glides Misty straight up part of the way to the centre and shrinks him', () => {
      const home = dockPoint(vw, vh, RADIUS, SAFE);
      expect(layout.misty.x).toBeCloseTo(vw / 2);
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

    it('puts the controls in a row below Misty and the choices above him', () => {
      expect(layout.back.y).toBe(layout.cancel.y);
      expect(layout.confirm.y).toBe(layout.cancel.y);
      expect(layout.back.x).toBeLessThan(layout.cancel.x);
      expect(layout.cancel.x).toBeLessThan(layout.confirm.x);
      expect(layout.cancel.y).toBeGreaterThan(layout.misty.y);
      expect(slots[0]!.y).toBeLessThan(layout.misty.y);
    });
  }
});
