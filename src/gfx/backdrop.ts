import { familyHue, oklchToSrgb, type Family, type Rgb } from './color';
import { bindTarget, createProgram, drawFullscreen, ensureTarget, deleteTarget, type Target } from './gl';
import frag from './shaders/backdrop.frag.glsl?raw';

/** The family hues the backdrop's color fields use, bright enough to keep the ink cheerful. */
const FIELD_FAMILIES: readonly Family[] = ['calm', 'connection', 'mixed', 'loss', 'approach'];

export interface BackdropColors {
  ink: Rgb;
  fields: Rgb[];
}

export function backdropColors(): BackdropColors {
  return {
    ink: oklchToSrgb(0.22, 0.045, 280),
    fields: FIELD_FAMILIES.map((f) => oklchToSrgb(0.58, 0.12, familyHue(f))),
  };
}

/** Fraction of the canvas resolution the backdrop renders at; it is soft, so less is fine. */
const BACKDROP_SCALE = 0.5;

/** Renders the drifting backdrop into a texture that later passes refract. */
export class Backdrop {
  private readonly prog;
  private target: Target | null = null;
  private readonly flat: Float32Array;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly colors: BackdropColors,
  ) {
    this.prog = createProgram(gl, 'backdrop', frag, ['uRes', 'uTime', 'uInk', 'uHues'] as const);
    this.flat = new Float32Array(colors.fields.flat());
  }

  render(width: number, height: number, time: number): WebGLTexture {
    const { gl, prog } = this;
    const w = Math.max(1, Math.round(width * BACKDROP_SCALE));
    const h = Math.max(1, Math.round(height * BACKDROP_SCALE));
    this.target = ensureTarget(gl, this.target, w, h);
    bindTarget(gl, this.target);
    gl.useProgram(prog.program);
    gl.uniform2f(prog.u.uRes, w, h);
    gl.uniform1f(prog.u.uTime, time);
    gl.uniform3f(prog.u.uInk, ...this.colors.ink);
    gl.uniform3fv(prog.u.uHues, this.flat);
    drawFullscreen(gl);
    return this.target.tex;
  }

  destroy(): void {
    if (this.target) deleteTarget(this.gl, this.target);
    this.gl.deleteProgram(this.prog.program);
  }
}
