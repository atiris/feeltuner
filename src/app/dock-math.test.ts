import { describe, expect, it } from "vitest";
import {
  clampToScreen,
  dockPoint,
  eyeOffset,
  mouthPath,
  rubberBand,
  beadPoints,
  BEAD,
  beadSpread,
  BEAD_SPACE,
} from "./dock-math";

const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

describe("dock", () => {
  it("rests centred at the bottom above the safe area", () => {
    expect(dockPoint(390, 844, 32, NO_INSETS)).toEqual({ x: 195, y: 796 });
    expect(
      dockPoint(390, 844, 32, {
        ...NO_INSETS,
        bottom: 20,
        left: 10,
        right: 30,
      }),
    ).toEqual({ x: 185, y: 776 });
  });

  it("spreads the bead row with the width: 1 up to 390 px, 1.8 from 900 px, linear between", () => {
    expect(beadSpread(320)).toBe(1);
    expect(beadSpread(390)).toBe(1);
    expect(beadSpread(645)).toBeCloseTo(1.4);
    expect(beadSpread(900)).toBeCloseTo(1.8);
    expect(beadSpread(1440)).toBeCloseTo(1.8);
  });

  it.each([
    [320, 6],
    [390, BEAD_SPACE],
    [1440, BEAD_SPACE * 1.8],
  ])(
    "keeps search, journal | help, games mirrored in his row, on screen, the same room edge to edge at %i px",
    (vw, room) => {
      const radius = 40;
      const dock = dockPoint(vw, 844, radius, NO_INSETS);
      const { search, journal, help, games } = beadPoints(dock, radius, vw, NO_INSETS);

      expect(dock.x - search.x).toBeCloseTo(help.x - dock.x);
      expect(dock.x - journal.x).toBeCloseTo(games.x - dock.x);
      expect(search.x - journal.x - BEAD).toBeCloseTo(room);
      // Bead to bead and Misty's rim to the nearest bead: one clear room.

      expect(games.x - help.x - BEAD).toBeCloseTo(room);
      expect(help.x - BEAD / 2 - (dock.x + radius)).toBeCloseTo(room);
      for (const b of [search, journal, help, games]) {
        expect(b.y).toBe(dock.y);
        expect(b.x - BEAD / 2).toBeGreaterThanOrEqual(0);
        expect(b.x + BEAD / 2).toBeLessThanOrEqual(vw);
      }
    },
  );

  it("keeps a dragged drop on screen", () => {
    expect(clampToScreen({ x: -50, y: 900 }, 390, 844, 32)).toEqual({
      x: 32,
      y: 812,
    });
  });

  it("lets a flung drop stretch at most 12 px past the edge, softly", () => {
    expect(rubberBand({ x: 200, y: 400 }, 390, 844, 32)).toEqual({
      x: 200,
      y: 400,
    });
    const far = rubberBand({ x: -5000, y: 9000 }, 390, 844, 32);
    expect(far.x).toBeGreaterThanOrEqual(32 - 12);
    expect(far.y).toBeLessThanOrEqual(812 + 12);
    const near = rubberBand({ x: 390 - 32 + 2, y: 400 }, 390, 844, 32);
    expect(near.x).toBeGreaterThan(390 - 32 + 1.5);
    expect(near.x).toBeLessThan(390 - 32 + 2);
    expect(rubberBand({ x: 400, y: 0 }, 390, 844, 32).x).toBeGreaterThan(
      near.x,
    );
  });
});

describe("kids face", () => {
  it("moves the eyes toward the pointer within a limit", () => {
    expect(eyeOffset(0, 0, 6)).toEqual({ x: 0, y: 0 });
    const far = eyeOffset(1000, 0, 6);
    expect(far.x).toBeCloseTo(6);
    expect(far.y).toBeCloseTo(0);
    expect(
      Math.hypot(eyeOffset(30, 40, 6).x, eyeOffset(30, 40, 6).y),
    ).toBeLessThan(6);
  });

  it("curves the mouth up for good moods and down for bad ones", () => {
    expect(mouthPath(1)).toBe("M -9 3 Q 0 12.00 9 3");
    expect(mouthPath(-1)).toBe("M -9 3 Q 0 -6.00 9 3");
    expect(mouthPath(5)).toBe(mouthPath(1));
  });
});
