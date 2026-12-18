import { oklchToSrgb, type Rgb } from './color';
import { bindTarget, createProgram, drawFullscreen, ensureTarget, deleteTarget, type Target } from './gl';
import frag from './shaders/backdrop.frag.glsl?raw';

/**
 * The liquid surface per theme (themes.md, Looks): a base with soft colour fields in warm
 * hues (OKLCH). No point lights and nothing on it; it only changes slowly over time.
 */
export interface Palette {
  base: { l: number; c: number; h: number };
  /** The fields' lightness; each field its own hue and chroma (peach clips first on light). */
  field: { l: number };
  fields: readonly { h: number; c: number }[];
  /** OKLab lightness each field (`base` for the base) wanders by. */
  wander: { field: number; base: number };
  /** How much lighter the top of the base is than its bottom (a factor on sRGB). */
  lift: number;
  /** The tilt sheen: a wide, soft light that slides across the glass with the tilt. */
  sheen: { rgb: Rgb; alpha: number };
  /** 1 on a light ground: drops and pools are shaped by shadow, their rims darken. */
  light: number;
}

/** Amber, apricot, peach, lemon-green and honey: the same hues in every theme. */
const WARM: readonly number[] = [85, 55, 30, 110, 70];
const tint = (...c: number[]) => WARM.map((h, i) => ({ h, c: c[i]! }));

/** Keyed `${theme}-${contrast}`; light standard is the default look. */
export const PALETTES = {
  'light-standard': {
    base: { l: 0.96, c: 0.02, h: 85 },
    field: { l: 0.88 },
    fields: tint(0.07, 0.055, 0.05, 0.07, 0.06),
    wander: { field: 0.02, base: 0.008 },
    lift: 1.02,
    sheen: { rgb: [1, 0.98, 0.94], alpha: 0.08 },
    light: 1,
  },
  'light-high': {
    base: { l: 0.97, c: 0.02, h: 85 },
    field: { l: 0.93 },
    fields: tint(0.045, 0.032, 0.028, 0.045, 0.037),
    wander: { field: 0.01, base: 0.004 },
    lift: 1.01,
    sheen: { rgb: [1, 0.98, 0.94], alpha: 0.06 },
    light: 1,
  },
  'dark-standard': {
    base: { l: 0.2, c: 0.04, h: 55 },
    field: { l: 0.42 },
    fields: tint(0.075, 0.085, 0.1, 0.075, 0.075),
    wander: { field: 0.03, base: 0.015 },
    lift: 1.2,
    sheen: { rgb: [1, 0.96, 0.88], alpha: 0.13 },
    light: 0,
  },
  'dark-high': {
    base: { l: 0.15, c: 0.03, h: 55 },
    field: { l: 0.32 },
    fields: tint(0.06, 0.065, 0.08, 0.06, 0.06),
    wander: { field: 0.015, base: 0.0075 },
    lift: 1.2,
    sheen: { rgb: [1, 0.96, 0.88], alpha: 0.1 },
    light: 0,
  },
} as const satisfies Record<string, Palette>;

export const paletteFor = (look: { theme: 'light' | 'dark'; contrast: 'standard' | 'high' }): Palette =>
  PALETTES[`${look.theme}-${look.contrast}`];

/** Degrees of hue each stop wanders by. */
const HUE_WANDER = 8;
/** Seconds of one wander cycle per stop (the base first), all within 60-120 s. */
const PERIODS: readonly number[] = [113, 67, 89, 101, 73, 79];

/** What one frame of the backdrop draws, and how the passes over it light the liquid. */
export interface BackdropColors {
  base: Rgb;
  fields: Rgb[];
  lift: number;
  sheen: [number, number, number, number];
  light: number;
}

/** Hue and lightness offsets of stop `i` at `t` seconds of the wander clock. */
function wander(i: number, t: number): { dh: number; dl: number } {
  const a = (2 * Math.PI * t) / PERIODS[i]! + i * 1.7;
  return { dh: HUE_WANDER * Math.sin(a), dl: Math.cos(a) };
}

/** The backdrop's colors at `t` seconds of its slow wander; 0 is the resting look. */
export function backdropColors(t: number, p: Palette): BackdropColors {
  const b = wander(0, t);
  return {
    base: oklchToSrgb(p.base.l + p.wander.base * b.dl, p.base.c, p.base.h + b.dh),
    fields: p.fields.map(({ h, c }, i) => {
      const w = wander(i + 1, t);
      return oklchToSrgb(p.field.l + p.wander.field * w.dl, c, h + w.dh);
    }),
    lift: p.lift,
    sheen: [...p.sheen.rgb, p.sheen.alpha],
    light: p.light,
  };
}

const lerp = (a: number, b: number, k: number): number => a + (b - a) * k;
const lerpAll = <T extends number[]>(a: T, b: T, k: number): T => a.map((v, i) => lerp(v, b[i]!, k)) as T;

/** A theme change fades from one look to the next (`k` 0..1). */
export function mixColors(a: BackdropColors, b: BackdropColors, k: number): BackdropColors {
  return {
    base: lerpAll(a.base, b.base, k),
    fields: a.fields.map((f, i) => lerpAll(f, b.fields[i]!, k)),
    lift: lerp(a.lift, b.lift, k),
    sheen: lerpAll(a.sheen, b.sheen, k),
    light: lerp(a.light, b.light, k),
  };
}

/** The sheen's size, in screens. */
export const SHEEN_RADIUS = 0.55;

/** Where the sheen's centre lies, as fractions of the screen (y down), for a tilt vector. */
export const sheenSpot = (tiltX: number, tiltY: number): { x: number; y: number } => ({
  x: 0.5 + tiltX * 0.3,
  y: 0.38 + tiltY * 0.3,
});

/** Fraction of the canvas resolution the backdrop renders at; it is soft, so less is fine. */
const BACKDROP_SCALE = 0.5;

/** Renders the drifting backdrop into a texture that later passes refract. */
export class Backdrop {
  private readonly prog;
  private target: Target | null = null;
  private readonly fields = new Float32Array(WARM.length * 3);

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.prog = createProgram(gl, 'backdrop', frag, ['uRes', 'uTime', 'uInk', 'uLift', 'uHues', 'uSheen', 'uSheenColor'] as const);
  }

  /** `time` moves the color fields; `tilt` the sheen. */
  render(width: number, height: number, time: number, colors: BackdropColors, tiltX: number, tiltY: number): WebGLTexture {
    const { gl, prog } = this;
    const w = Math.max(1, Math.round(width * BACKDROP_SCALE));
    const h = Math.max(1, Math.round(height * BACKDROP_SCALE));
    this.fields.set(colors.fields.flat());
    this.target = ensureTarget(gl, this.target, w, h);
    bindTarget(gl, this.target);
    gl.useProgram(prog.program);
    gl.uniform2f(prog.u.uRes, w, h);
    gl.uniform1f(prog.u.uTime, time);
    gl.uniform3f(prog.u.uInk, ...colors.base);
    gl.uniform1f(prog.u.uLift, colors.lift);
    gl.uniform3fv(prog.u.uHues, this.fields);
    const spot = sheenSpot(tiltX, tiltY);
    gl.uniform3f(prog.u.uSheen, spot.x, 1 - spot.y, SHEEN_RADIUS);
    gl.uniform4f(prog.u.uSheenColor, ...colors.sheen);
    drawFullscreen(gl);
    return this.target.tex;
  }

  destroy(): void {
    if (this.target) deleteTarget(this.gl, this.target);
    this.gl.deleteProgram(this.prog.program);
  }
}
