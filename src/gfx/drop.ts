import { dropTint, type DropParams, type DropPlacement } from './drop-params';
import { createProgram, drawFullscreen } from './gl';
import type { BodyShape } from './spring';
import frag from './shaders/drop.frag.glsl?raw';

const UNIFORMS = [
  'uBack',
  'uRes',
  'uCenter',
  'uRadius',
  'uScale',
  'uLean',
  'uFlatten',
  'uRefract',
  'uTint',
  'uTintAmt',
  'uVisible',
  'uTile',
  'uAbsorb',
  'uPigments',
  'uOrbit',
] as const;

/** Draws the backdrop texture to the bound framebuffer with the drop composited on top. */
export class DropPass {
  private readonly prog;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.prog = createProgram(gl, 'drop', frag, UNIFORMS);
  }

  /** `scale` converts CSS px to drawing-buffer px. */
  render(
    backdrop: WebGLTexture,
    width: number,
    height: number,
    scale: number,
    place: DropPlacement,
    params: DropParams,
    shape: BodyShape,
    tile = 0,
    seconds = 0,
    absorb?: { color: readonly [number, number, number]; strength: number },
  ): void {
    const { gl, prog } = this;
    const u = prog.u;
    gl.useProgram(prog.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, backdrop);
    gl.uniform1f(u.uTile, tile);
    const colors = place.pigments;
    gl.uniform2f(u.uOrbit, seconds, colors?.length ?? 0);
    if (colors?.length) gl.uniform3fv(u.uPigments, colors.flat());
    if (absorb) gl.uniform4f(u.uAbsorb, ...absorb.color, absorb.strength);
    else gl.uniform4f(u.uAbsorb, 0, 0, 0, 0);
    gl.uniform1i(u.uBack, 0);
    gl.uniform2f(u.uRes, width, height);
    gl.uniform2f(u.uCenter, place.x * scale, height - place.y * scale);
    gl.uniform1f(u.uRadius, params.radius * scale);
    gl.uniform2f(u.uScale, shape.sx, shape.sy);
    gl.uniform2f(u.uLean, shape.leanX, shape.leanY);
    gl.uniform1f(u.uFlatten, tile ? 0.025 : params.flatten);
    gl.uniform1f(u.uRefract, params.refraction);
    gl.uniform3f(u.uTint, ...dropTint(params.tintHue));
    gl.uniform1f(u.uTintAmt, params.tintAmount);
    gl.uniform1f(u.uVisible, place.visible ? 1 : 0);
    drawFullscreen(gl);
  }

  destroy(): void {
    this.gl.deleteProgram(this.prog.program);
  }
}
