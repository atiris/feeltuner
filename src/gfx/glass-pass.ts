import { bindTarget, createProgram, deleteTarget, drawFullscreen, ensureTarget, type Target } from './gl';
import { MAX_GLASS, glassStretch, type Glass } from './glass';
import type { GlassLook } from './looks';
import frag from './shaders/glass.frag.glsl?raw';

/** The largest lens offset the glass map stores, CSS px (the field pass reads it back). */
export const GLASS_REACH = 200;

/**
 * Renders the droplets on the glass into a map the field pass reads with one texel per
 * pixel (see `glass.frag.glsl`). The loop over every drop per pixel is the dear part, so
 * the map is drawn again only when a drop or the size changed: while drops rest, never.
 */
export class GlassPass {
  private readonly prog;
  private target: Target | null = null;
  private readonly packed = new Float32Array(MAX_GLASS * 4);
  private drawn = new Float32Array(0);
  private drawnScale = 0;
  private drawnLook: GlassLook | null = null;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.prog = createProgram(gl, 'glass', frag, ['uPx', 'uReach', 'uGlassCount', 'uGlass', 'uLook'] as const);
  }

  /**
   * `scale` converts CSS px (y down) to drawing-buffer px (y up). Each drop packs its
   * stretch and seed into one float. Leaves the map's framebuffer bound when it draws.
   */
  render(width: number, height: number, scale: number, glass: Pick<Glass, 'drops' | 'look'>): WebGLTexture {
    const { gl, prog, packed } = this;
    const { drops, look } = glass;
    const wet = drops.filter((d) => d.r > 0.5).slice(0, MAX_GLASS);
    wet.forEach((d, i) => {
      const pack = Math.floor(glassStretch(d) * 100) + d.seed * 0.99;
      packed.set([d.x * scale, height - d.y * scale, d.r * scale, pack], i * 4);
    });
    const now = packed.subarray(0, wet.length * 4);
    const fresh = this.target?.width === width && this.target.height === height;
    if (fresh && scale === this.drawnScale && look === this.drawnLook && sameValues(now, this.drawn)) {
      return this.target!.tex;
    }

    this.target = ensureTarget(gl, this.target, width, height);
    bindTarget(gl, this.target);
    gl.useProgram(prog.program);
    gl.uniform1f(prog.u.uPx, scale);
    gl.uniform1f(prog.u.uReach, GLASS_REACH * scale);
    gl.uniform1i(prog.u.uGlassCount, wet.length);
    if (wet.length) gl.uniform4fv(prog.u.uGlass, now);
    gl.uniform2f(prog.u.uLook, look.cover, look.light);
    drawFullscreen(gl);
    this.drawn = now.slice();
    this.drawnScale = scale;
    this.drawnLook = look;
    return this.target.tex;
  }

  destroy(): void {
    if (this.target) deleteTarget(this.gl, this.target);
    this.gl.deleteProgram(this.prog.program);
  }
}

function sameValues(a: Float32Array, b: Float32Array): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return false;
  return true;
}
