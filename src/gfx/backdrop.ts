import { oklchToSrgb, type Rgb } from './color';
import { bindTarget, createProgram, drawFullscreen, ensureTarget, deleteTarget, type Target } from './gl';
import frag from './shaders/backdrop.frag.glsl?raw';

/**
 * A clear, sunny surface: warm ink with soft color fields in light warm hues (OKLCH).
 * No point lights and nothing on it; it only changes slowly over time.
 */
const INK = { l: 0.3, c: 0.05, h: 55 };
const FIELD_L = 0.66;
const FIELD_C = 0.13;
const FIELD_HUES: readonly number[] = [85, 55, 30, 110, 70];

/** How far each stop wanders: degrees of hue, OKLab lightness (the ink less). */
const HUE_WANDER = 8;
const L_WANDER = 0.03;
const INK_L_WANDER = 0.015;
/** Seconds of one wander cycle per stop (the ink first), all within 60-120 s. */
const PERIODS: readonly number[] = [113, 67, 89, 101, 73, 79];

export interface BackdropColors {
  ink: Rgb;
  fields: Rgb[];
}

/** Hue and lightness offsets of stop `i` at `t` seconds of the wander clock. */
function wander(i: number, t: number): { dh: number; dl: number } {
  const a = (2 * Math.PI * t) / PERIODS[i]! + i * 1.7;
  return { dh: HUE_WANDER * Math.sin(a), dl: Math.cos(a) };
}

/** The backdrop's colors at `t` seconds of its slow wander; 0 is the resting look. */
export function backdropColors(t = 0): BackdropColors {
  const ink = wander(0, t);
  return {
    ink: oklchToSrgb(INK.l + INK_L_WANDER * ink.dl, INK.c, INK.h + ink.dh),
    fields: FIELD_HUES.map((h, i) => {
      const w = wander(i + 1, t);
      return oklchToSrgb(FIELD_L + L_WANDER * w.dl, FIELD_C, h + w.dh);
    }),
  };
}

/** The sheen: a wide, soft warm-white light that slides across the glass with the tilt. */
export const SHEEN = { rgb: [1, 0.96, 0.88] as Rgb, alpha: 0.13, radius: 0.55 };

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
  private readonly fields = new Float32Array(FIELD_HUES.length * 3);

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.prog = createProgram(gl, 'backdrop', frag, ['uRes', 'uTime', 'uInk', 'uHues', 'uSheen', 'uSheenColor'] as const);
  }

  /** `time` moves the color fields; `wanderTime` moves their hue and lightness; `tilt` the sheen. */
  render(width: number, height: number, time: number, wanderTime: number, tiltX: number, tiltY: number): WebGLTexture {
    const { gl, prog } = this;
    const w = Math.max(1, Math.round(width * BACKDROP_SCALE));
    const h = Math.max(1, Math.round(height * BACKDROP_SCALE));
    const colors = backdropColors(wanderTime);
    this.fields.set(colors.fields.flat());
    this.target = ensureTarget(gl, this.target, w, h);
    bindTarget(gl, this.target);
    gl.useProgram(prog.program);
    gl.uniform2f(prog.u.uRes, w, h);
    gl.uniform1f(prog.u.uTime, time);
    gl.uniform3f(prog.u.uInk, ...colors.ink);
    gl.uniform3fv(prog.u.uHues, this.fields);
    const spot = sheenSpot(tiltX, tiltY);
    gl.uniform3f(prog.u.uSheen, spot.x, 1 - spot.y, SHEEN.radius);
    gl.uniform4f(prog.u.uSheenColor, ...SHEEN.rgb, SHEEN.alpha);
    drawFullscreen(gl);
    return this.target.tex;
  }

  destroy(): void {
    if (this.target) deleteTarget(this.gl, this.target);
    this.gl.deleteProgram(this.prog.program);
  }
}
