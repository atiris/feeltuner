/**
 * Look variants the owner compares on `#/variants`: A is the current look, B and C are
 * clear alternatives. Each is a parameter set the stage, the glass and the drop read;
 * A's values reproduce the look as it was before the variants existed.
 */

export type Look = 'A' | 'B' | 'C';
export const LOOKS: readonly Look[] = ['A', 'B', 'C'];

/** What the render stage draws differently per variant. */
export interface StageLooks {
  backdrop: Look;
  misty: Look;
}

/** The backdrop's ink and color fields in OKLCH; `hues` null keeps the family hues. */
export interface BackdropLook {
  ink: [number, number, number];
  fieldL: number;
  fieldC: number;
  hues: readonly number[] | null;
}

/** Water on the glass: how many drops (x the tier's count), their sizes and how often they move. */
export interface GlassLook {
  density: number;
  rMin: number;
  rMax: number;
  /** Size curve: higher gives more tiny drops. */
  sizePow: number;
  /** Seconds between two slides anywhere on the glass, on average. */
  slideEvery: number;
  /** A slide runs this many radii down, at least and at most. */
  run: [number, number];
  /** How much a drop replaces what lies behind it, and its light (band, rim, caustic). */
  cover: number;
  light: number;
}

export interface BackgroundLook {
  backdrop: BackdropLook;
  glass: GlassLook;
}

export const BACKGROUND_LOOKS: Record<Look, BackgroundLook> = {
  A: {
    backdrop: {
      ink: [0.22, 0.045, 280],
      fieldL: 0.58,
      fieldC: 0.12,
      hues: null,
    },
    glass: {
      density: 1,
      rMin: 1.6,
      rMax: 15,
      sizePow: 3,
      slideEvery: 4.5,
      run: [2, 7],
      cover: 0.55,
      light: 1,
    },
  },
  // Sunny glass: a few large, very clear drops on a lighter warm backdrop, nearly still.
  B: {
    backdrop: {
      ink: [0.3, 0.05, 55],
      fieldL: 0.66,
      fieldC: 0.13,
      hues: [85, 55, 30, 110, 70],
    },
    glass: {
      density: 0.35,
      rMin: 7,
      rMax: 30,
      sizePow: 1.6,
      slideEvery: 26,
      run: [1.5, 3],
      cover: 0.85,
      light: 1.5,
    },
  },
  // Dew: dense tiny beads that now and then run into each other, in cool morning light.
  C: {
    backdrop: {
      ink: [0.21, 0.04, 235],
      fieldL: 0.6,
      fieldC: 0.09,
      hues: [205, 185, 230, 165, 250],
    },
    glass: {
      density: 1.6,
      rMin: 1.5,
      rMax: 7,
      sizePow: 2,
      slideEvery: 2.6,
      run: [6, 18],
      cover: 0.6,
      light: 1.3,
    },
  },
};

/**
 * Misty, the dock drop. `clear` thins the tint and the darkening (more transparent
 * glass), `rim` brightens the hairline at the edge, `glow` adds a soft inner light,
 * `core` fills the middle with the tint (an opaque gel), `round` scales his flattening.
 */
export interface MistyLook {
  clear: number;
  rim: number;
  glow: number;
  core: number;
  round: number;
}

export const MISTY_LOOKS: Record<Look, MistyLook> = {
  A: { clear: 0, rim: 0, glow: 0, core: 0, round: 1 },
  B: { clear: 1, rim: 1, glow: 1, core: 0, round: 1 },
  C: { clear: 0, rim: 0, glow: 0, core: 1, round: 0.3 },
};
