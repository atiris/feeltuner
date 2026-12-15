/** Small WebGL2 helpers shared by every liquid effect (no engine, no three.js). */

export function createContext(canvas: HTMLCanvasElement): WebGL2RenderingContext | null {
  try {
    return canvas.getContext('webgl2', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }
}

/** Vertex shader for a single triangle covering the viewport; needs no buffers. */
export const FULLSCREEN_VERT = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

function withLineNumbers(src: string, log: string): string {
  const bad = new Set([...log.matchAll(/ERROR: \d+:(\d+)/g)].map((m) => Number(m[1])));
  return src
    .split('\n')
    .map((line, i) => `${bad.has(i + 1) ? '>' : ' '}${String(i + 1).padStart(4)} ${line}`)
    .join('\n');
}

function compileShader(gl: WebGL2RenderingContext, type: number, src: string, name: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, src);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    const log = gl.getShaderInfoLog(shader) ?? '';
    gl.deleteShader(shader);
    const kind = type === gl.VERTEX_SHADER ? 'vertex' : 'fragment';
    throw new Error(`${name} ${kind} shader failed:\n${log}\n${withLineNumbers(src, log)}`);
  }
  return shader;
}

export interface Program<U extends string> {
  program: WebGLProgram;
  u: Record<U, WebGLUniformLocation | null>;
}

/** Compiles and links a program and looks up the named uniforms; errors carry source lines. */
export function createProgram<U extends string>(
  gl: WebGL2RenderingContext,
  name: string,
  fragSrc: string,
  uniforms: readonly U[],
  vertSrc: string = FULLSCREEN_VERT,
): Program<U> {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vertSrc, name);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragSrc, name);
  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(`${name} program failed to link:\n${gl.getProgramInfoLog(program) ?? ''}`);
  }
  const u = {} as Record<U, WebGLUniformLocation | null>;
  for (const key of uniforms) u[key] = gl.getUniformLocation(program, key);
  return { program, u };
}

/** Draws the bound program over the whole viewport of the bound framebuffer. */
export function drawFullscreen(gl: WebGL2RenderingContext): void {
  gl.drawArrays(gl.TRIANGLES, 0, 3);
}

export interface Target {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  width: number;
  height: number;
}

/** An RGBA8 color target with linear filtering, for passes that later passes sample. */
export function createTarget(gl: WebGL2RenderingContext, width: number, height: number): Target {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex, width, height };
}

/** Returns the same target when the size matches, else a fresh one (the old is deleted). */
export function ensureTarget(
  gl: WebGL2RenderingContext,
  target: Target | null,
  width: number,
  height: number,
): Target {
  if (target && target.width === width && target.height === height) return target;
  if (target) deleteTarget(gl, target);
  return createTarget(gl, width, height);
}

export function deleteTarget(gl: WebGL2RenderingContext, target: Target): void {
  gl.deleteFramebuffer(target.fbo);
  gl.deleteTexture(target.tex);
}

export function bindTarget(gl: WebGL2RenderingContext, target: Target | null, canvas?: HTMLCanvasElement): void {
  gl.bindFramebuffer(gl.FRAMEBUFFER, target?.fbo ?? null);
  gl.viewport(0, 0, target?.width ?? canvas!.width, target?.height ?? canvas!.height);
}

/**
 * Sizes the drawing buffer to the canvas's CSS box times `scale` (device pixel ratio,
 * capped by the tier). Returns true when the size changed.
 */
export function resizeCanvas(canvas: HTMLCanvasElement, scale: number): boolean {
  const w = Math.max(1, Math.round(canvas.clientWidth * scale));
  const h = Math.max(1, Math.round(canvas.clientHeight * scale));
  if (canvas.width === w && canvas.height === h) return false;
  canvas.width = w;
  canvas.height = h;
  return true;
}

/**
 * What a frame asks for next: `busy` renders every display frame, `ambient` only slow
 * drift (capped at 30 fps to save battery), `idle` sleeps until `wake()`.
 */
export type FrameDemand = 'busy' | 'ambient' | 'idle';

const AMBIENT_INTERVAL_MS = 1000 / 30 - 2;

/** requestAnimationFrame loop that sleeps when idle and while the tab is hidden. */
export class RenderLoop {
  private raf = 0;
  private last = 0;
  private lastDraw = 0;
  private demand: FrameDemand = 'busy';
  private frames = 0;
  private fpsStart = 0;
  /** Frames drawn per second over the last full second. */
  fps = 0;

  constructor(private readonly frame: (dtSeconds: number, nowMs: number) => FrameDemand) {
    document.addEventListener('visibilitychange', this.onVisibility);
  }

  wake(): void {
    this.demand = 'busy';
    if (!this.raf && !document.hidden) {
      this.last = this.fpsStart = performance.now();
      this.frames = 0;
      this.raf = requestAnimationFrame(this.tick);
    }
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    document.removeEventListener('visibilitychange', this.onVisibility);
  }

  private readonly onVisibility = (): void => {
    if (document.hidden) {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    } else {
      this.wake();
    }
  };

  private readonly tick = (now: number): void => {
    this.raf = 0;
    if (this.demand === 'ambient' && now - this.lastDraw < AMBIENT_INTERVAL_MS) {
      this.raf = requestAnimationFrame(this.tick);
      return;
    }
    const dt = Math.min((now - this.last) / 1000, 0.1);
    this.last = now;
    this.lastDraw = now;
    this.demand = this.frame(dt, now);
    this.countFps(now);
    if (this.demand !== 'idle') this.raf = requestAnimationFrame(this.tick);
  };

  private countFps(now: number): void {
    this.frames++;
    if (now - this.fpsStart >= 1000) {
      this.fps = Math.round((this.frames * 1000) / (now - this.fpsStart));
      this.frames = 0;
      this.fpsStart = now;
    }
  }
}
