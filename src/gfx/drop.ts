import { dropTint, type DropParams, type DropPlacement } from './drop-params';
import { createProgram, drawFullscreen } from './gl';
import type { MistyLook } from './looks';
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
  'uLook',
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
    look: MistyLook,
  ): void {
    const { gl, prog } = this;
    const u = prog.u;
    gl.useProgram(prog.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, backdrop);
    gl.uniform1i(u.uBack, 0);
    gl.uniform2f(u.uRes, width, height);
    gl.uniform2f(u.uCenter, place.x * scale, height - place.y * scale);
    gl.uniform1f(u.uRadius, params.radius * scale);
    gl.uniform2f(u.uScale, shape.sx, shape.sy);
    gl.uniform2f(u.uLean, shape.leanX, shape.leanY);
    gl.uniform1f(u.uFlatten, params.flatten * look.round);
    gl.uniform1f(u.uRefract, params.refraction);
    gl.uniform3f(u.uTint, ...dropTint(params.tintHue));
    // Clearer glass carries less of the mood color.
    gl.uniform1f(u.uTintAmt, params.tintAmount * (1 - 0.6 * look.clear));
    gl.uniform4f(u.uLook, look.clear, look.rim, look.glow, look.core);
    gl.uniform1f(u.uVisible, place.visible ? 1 : 0);
    drawFullscreen(gl);
  }

  destroy(): void {
    this.gl.deleteProgram(this.prog.program);
  }
}
