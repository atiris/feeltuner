import type { Rgb } from './color';
import { bindTarget, createProgram, deleteTarget, drawFullscreen, ensureTarget, type Target } from './gl';
import frag from './shaders/swirl.frag.glsl?raw';

/** Fraction of the canvas resolution the dye lives at. */
const DYE_SCALE = 0.25;
const DURATION = 1.8;
/** Color pours in during this first part of the swirl. */
const INJECT_FOR = 0.45;
const SPIN = 3.2;

/**
 * The fluid swirl of big moments (`high` tier only): a short burst of dye advection at a
 * quarter resolution, ping-ponged between two targets, that the field pass overlays.
 */
export class Swirl {
  private readonly prog;
  private a: Target | null = null;
  private b: Target | null = null;
  private time = -1;
  private center: [number, number] = [0, 0];
  private radius = 0;
  private colors: [Rgb, Rgb] = [
    [1, 1, 1],
    [1, 1, 1],
  ];

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.prog = createProgram(gl, 'swirl', frag, [
      'uDye',
      'uRes',
      'uCenter',
      'uRadius',
      'uSpin',
      'uDt',
      'uTime',
      'uColor',
      'uInject',
    ] as const);
  }

  get active(): boolean {
    return this.time >= 0;
  }

  /** Starts a swirl at (x, y) in canvas px (y up) with a radius in canvas px. */
  start(x: number, y: number, radius: number, colors: [Rgb, Rgb]): void {
    this.time = 0;
    this.center = [x * DYE_SCALE, y * DYE_SCALE];
    this.radius = radius * DYE_SCALE;
    this.colors = colors;
    this.clearTargets();
  }

  /** How strongly the field pass shows the dye now: quick in, slow out. */
  amount(): number {
    if (!this.active) return 0;
    const t = this.time;
    const rise = Math.min(t / 0.15, 1);
    const fall = 1 - smoothstep(DURATION * 0.5, DURATION, t);
    return rise * fall;
  }

  /** Advances the dye; returns its texture, or null when no swirl runs. */
  step(dt: number, width: number, height: number): WebGLTexture | null {
    if (!this.active) return null;
    const { gl, prog } = this;
    const w = Math.max(1, Math.round(width * DYE_SCALE));
    const h = Math.max(1, Math.round(height * DYE_SCALE));
    const fresh = !this.a || this.a.width !== w || this.a.height !== h;
    this.a = ensureTarget(gl, this.a, w, h);
    this.b = ensureTarget(gl, this.b, w, h);
    if (fresh) this.clearTargets();

    this.time += dt;
    if (this.time >= DURATION) {
      this.time = -1;
      return null;
    }
    const spin = SPIN * (1 - this.time / DURATION);
    const inject = this.time < INJECT_FOR ? Math.min(1, dt * 9) : 0;

    bindTarget(gl, this.b);
    gl.useProgram(prog.program);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.a.tex);
    const u = prog.u;
    gl.uniform1i(u.uDye, 0);
    gl.uniform2f(u.uRes, w, h);
    gl.uniform2f(u.uCenter, ...this.center);
    gl.uniform1f(u.uRadius, this.radius);
    gl.uniform1f(u.uSpin, spin);
    gl.uniform1f(u.uDt, dt);
    gl.uniform1f(u.uTime, this.time);
    gl.uniform3fv(u.uColor, this.colors.flat());
    gl.uniform1f(u.uInject, inject);
    drawFullscreen(gl);
    [this.a, this.b] = [this.b, this.a];
    return this.a.tex;
  }

  destroy(): void {
    if (this.a) deleteTarget(this.gl, this.a);
    if (this.b) deleteTarget(this.gl, this.b);
    this.gl.deleteProgram(this.prog.program);
  }

  private clearTargets(): void {
    const { gl } = this;
    for (const t of [this.a, this.b]) {
      if (!t) continue;
      bindTarget(gl, t);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
    }
  }
}

function smoothstep(a: number, b: number, x: number): number {
  const t = Math.min(Math.max((x - a) / (b - a), 0), 1);
  return t * t * (3 - 2 * t);
}
