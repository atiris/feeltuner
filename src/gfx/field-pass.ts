import { BLEND, MAX_BALLS, MAX_RIPPLES, RIPPLE_LIFE, stretchOf, type Field } from './field';
import { createProgram, drawFullscreen } from './gl';
import { MAX_GLASS, glassStretch, type GlassDrop } from './glass';
import frag from './shaders/field.frag.glsl?raw';

const UNIFORMS = [
  'uBack',
  'uDye',
  'uRes',
  'uTime',
  'uPx',
  'uK',
  'uCount',
  'uBall',
  'uLab',
  'uRippleCount',
  'uRipple',
  'uDyeAmt',
  'uGlassCount',
  'uGlass',
] as const;

/** How far a ripple ring travels, CSS px. */
const RIPPLE_REACH = 110;

/** Draws the backdrop with the field's pools, ripples and swirl dye into the bound target. */
export class FieldPass {
  private readonly prog;
  private readonly ball = new Float32Array(MAX_BALLS * 4);
  private readonly lab = new Float32Array(MAX_BALLS * 4);
  private readonly ripple = new Float32Array(MAX_RIPPLES * 4);
  private readonly glass = new Float32Array(MAX_GLASS * 4);

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.prog = createProgram(gl, 'field', frag, UNIFORMS);
  }

  /**
   * `scale` converts CSS px (y down) to drawing-buffer px (y up). The glass drops go
   * under the pools; each packs its stretch and seed into one float (WebGL2 only
   * promises 224 fragment vec4 uniforms: 64 + 64 + 8 + 40 fit).
   */
  render(
    backdrop: WebGLTexture,
    dye: WebGLTexture | null,
    dyeAmount: number,
    width: number,
    height: number,
    scale: number,
    time: number,
    field: Field,
    drops: readonly GlassDrop[],
  ): void {
    const { gl, prog, ball, lab, ripple, glass } = this;
    const wet = drops.filter((d) => d.r > 0.5).slice(0, MAX_GLASS);
    wet.forEach((d, i) => {
      const pack = Math.floor(glassStretch(d) * 100) + d.seed * 0.99;
      glass.set([d.x * scale, height - d.y * scale, d.r * scale, pack], i * 4);
    });
    const balls = field.balls.slice(0, MAX_BALLS);
    balls.forEach((b, i) => {
      const [sx, sy] = stretchOf(b);
      ball.set([b.x * scale, height - b.y * scale, b.r * scale, sx], i * 4);
      // A faint ball carries its lightness negated (OKLab L is never below 0).
      lab.set([b.faint ? -b.lab[0] : b.lab[0], b.lab[1], b.lab[2], -sy], i * 4);
    });
    const ripples = field.ripples.slice(-MAX_RIPPLES);
    ripples.forEach((r, i) => {
      ripple.set([r.x * scale, height - r.y * scale, r.age / RIPPLE_LIFE, RIPPLE_REACH * scale], i * 4);
    });

    const u = prog.u;
    gl.useProgram(prog.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, backdrop);
    gl.uniform1i(u.uBack, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, dye);
    gl.uniform1i(u.uDye, 1);
    gl.uniform2f(u.uRes, width, height);
    gl.uniform1f(u.uTime, time);
    gl.uniform1f(u.uPx, scale);
    gl.uniform1f(u.uK, BLEND * scale);
    gl.uniform1i(u.uCount, balls.length);
    if (balls.length) {
      gl.uniform4fv(u.uBall, ball, 0, balls.length * 4);
      gl.uniform4fv(u.uLab, lab, 0, balls.length * 4);
    }
    gl.uniform1i(u.uRippleCount, ripples.length);
    if (ripples.length) gl.uniform4fv(u.uRipple, ripple, 0, ripples.length * 4);
    gl.uniform1f(u.uDyeAmt, dye ? dyeAmount : 0);
    gl.uniform1i(u.uGlassCount, wet.length);
    if (wet.length) gl.uniform4fv(u.uGlass, glass, 0, wet.length * 4);
    drawFullscreen(gl);
    gl.activeTexture(gl.TEXTURE0);
  }

  destroy(): void {
    this.gl.deleteProgram(this.prog.program);
  }
}
