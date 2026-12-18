import { oklabToSrgb } from './color';
import type { Ball } from './field';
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
  'uGather',
  'uStream',
  'uColor',
  'uLight',
] as const;

/** Draws the backdrop texture to the bound framebuffer with the drop composited on top. */
export class DropPass {
  private readonly prog;
  /** 1 on a light ground (`BackdropColors.light`). */
  light = 0;
  // Each stream has its own clock. Start mid-fade so the first frame already has colour.
  private readonly streams = Array.from({ length: 4 }, (_, i) => ({
    speed: 0.86 + Math.random() * 0.42,
    start: -0.5 - i * 0.68,
    duration: 3.2 + Math.random() * 1.6,
  }));
  private readonly orbit = new Float32Array(8);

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
    streams?: Ball[],
  ): void {
    const { gl, prog } = this;
    const u = prog.u;
    gl.useProgram(prog.program);
    gl.uniform1f(prog.u.uLight, this.light);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, backdrop);
    gl.uniform1f(u.uTile, tile);
    const progress = place.forming ?? 0;
    gl.uniform2f(u.uGather, streams?.length ?? 0, progress);
    if (streams?.length) {
      gl.uniform3fv(u.uStream, streams.flatMap(b => [
        (b.x - place.x) / params.radius * (1 - progress),
        (place.y - b.y) / params.radius * (1 - progress),
        b.r / params.radius,
      ]));
      gl.uniform3fv(u.uColor, streams.flatMap(b => oklabToSrgb(b.lab)));
    }
    const colors = place.pigments;
    if (colors?.length) {
      this.orbit.fill(0);
      colors.forEach((_, i) => {
        const stream = this.streams[i]!;
        if (seconds >= stream.start + stream.duration) {
          stream.start = seconds + Math.random() * 0.85;
          stream.duration = 2.8 + Math.random() * 2.1;
        }
        const t = Math.max(0, (seconds - stream.start) / stream.duration);
        const phase = i * 2 * Math.PI / colors.length;
        this.orbit[2 * i] = phase + seconds * stream.speed + 0.16 * Math.sin(seconds + phase);
        this.orbit[2 * i + 1] = Math.sin(Math.PI * t) ** 2;
      });
      gl.uniform3fv(u.uPigments, colors.flat());
    } else {
      this.orbit.fill(0);
    }
    gl.uniform2fv(u.uOrbit, this.orbit);
    if (absorb) gl.uniform4f(u.uAbsorb, ...absorb.color, absorb.strength);
    else gl.uniform4f(u.uAbsorb, 0, 0, 0, 0);
    gl.uniform1i(u.uBack, 0);
    gl.uniform2f(u.uRes, width, height);
    gl.uniform2f(u.uCenter, place.x * scale, height - place.y * scale);
    gl.uniform1f(u.uRadius, params.radius * scale);
    gl.uniform2f(u.uScale, shape.sx, shape.sy);
    gl.uniform2f(u.uLean, shape.leanX, shape.leanY);
    gl.uniform1f(u.uFlatten, tile || streams ? 0.025 : params.flatten);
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
