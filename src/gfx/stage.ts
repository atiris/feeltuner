import { Backdrop, backdropColors } from './backdrop';
import { DropPass } from './drop';
import { hitsDrop, type DropParams, type DropPlacement } from './drop-params';
import { RenderLoop, bindTarget, createContext, resizeCanvas, type FrameDemand } from './gl';
import { DropBody } from './spring';
import type { Tier } from './tiers';

/** The render layer behind the UI: backdrop plus drop, in whichever tier the device runs. */
export interface Stage {
  readonly tier: Tier;
  setParams(params: DropParams): void;
  place(placement: DropPlacement): void;
  /** Pointer in viewport CSS px; `mouse` false for touch and pen. */
  pointerMove(x: number, y: number, mouse: boolean): void;
  pointerLeave(): void;
  /** Starts a press when the point is on the drop; returns whether it was. */
  pressAt(x: number, y: number): boolean;
  release(): void;
  /** Frames drawn per second, 0 when nothing animates. */
  fps(): number;
  /** Switches between `high` and `low` in place; false when the stage cannot. */
  retier(tier: Tier): boolean;
  /** Times the next `frames` frames in ms (keeps the loop busy meanwhile). */
  probe(frames: number): Promise<number[]>;
  destroy(): void;
}

/** After this long without input the ambient drift and breathing pause to save power. */
const IDLE_AFTER_MS = 45_000;

const pixelScale = (tier: Tier): number => Math.min(devicePixelRatio || 1, 2) * (tier === 'low' ? 0.5 : 1);

/** The WebGL2 stage, or null when the device has no WebGL2 or the shaders fail. */
export function createGlStage(
  canvas: HTMLCanvasElement,
  initialTier: 'high' | 'low',
  initialParams: DropParams,
  initialPlace: DropPlacement,
): Stage | null {
  const gl = createContext(canvas);
  if (!gl) return null;

  let tier: Tier = initialTier;
  let params = initialParams;
  let place = initialPlace;
  let time = 0;
  let lastInput = performance.now();
  let probeTimes: number[] = [];
  let probeLeft = 0;
  let probeLast = 0;
  let probeDone: ((ms: number[]) => void) | null = null;
  const body = new DropBody({ wobble: params.wobble, arousal: params.arousal });
  const colors = backdropColors();
  let backdrop: Backdrop;
  let dropPass: DropPass;

  const build = (): void => {
    backdrop = new Backdrop(gl, colors);
    dropPass = new DropPass(gl);
  };
  try {
    build();
  } catch (err) {
    console.error(err);
    return null;
  }

  const frame = (dt: number, now: number): FrameDemand => {
    if (gl.isContextLost()) return 'idle';
    const scale = pixelScale(tier);
    resizeCanvas(canvas, scale);
    time += dt;
    body.step(dt);
    const tex = backdrop.render(canvas.width, canvas.height, time);
    bindTarget(gl, null, canvas);
    dropPass.render(tex, canvas.width, canvas.height, canvas.width / canvas.clientWidth, place, params, body.shape());

    if (probeLeft > 0) {
      if (probeLast) probeTimes.push(now - probeLast);
      probeLast = now;
      if (--probeLeft === 0) {
        probeDone?.(probeTimes);
        probeDone = null;
      }
      return 'busy';
    }
    if (body.moving) return 'busy';
    return now - lastInput > IDLE_AFTER_MS ? 'idle' : 'ambient';
  };

  const loop = new RenderLoop(frame);
  const touched = (): void => {
    lastInput = performance.now();
    loop.wake();
  };
  const observer = new ResizeObserver(touched);
  observer.observe(canvas);

  const onLost = (e: Event): void => e.preventDefault();
  const onRestored = (): void => {
    build();
    touched();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  canvas.addEventListener('webglcontextrestored', onRestored);
  touched();

  return {
    get tier() {
      return tier;
    },
    setParams(next) {
      params = next;
      body.params.wobble = next.wobble;
      body.params.arousal = next.arousal;
      touched();
    },
    place(next) {
      place = next;
      touched();
    },
    pointerMove(x, y, mouse) {
      // Canvas y runs down, the body thinks y up.
      body.setPointer(x - place.x, place.y - y, params.radius, mouse && place.visible);
      touched();
    },
    pointerLeave() {
      body.clearPointer();
      touched();
    },
    pressAt(x, y) {
      if (!hitsDrop(place, params.radius, x, y)) return false;
      body.press();
      touched();
      return true;
    },
    release() {
      if (!body.isPressed) return;
      body.release();
      touched();
    },
    fps: () => loop.fps,
    retier(next) {
      if (next === 'static') return false;
      tier = next;
      touched();
      return true;
    },
    probe(frames) {
      probeTimes = [];
      probeLast = 0;
      probeLeft = frames + 1;
      touched();
      return new Promise((resolve) => (probeDone = resolve));
    },
    destroy() {
      loop.destroy();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      backdrop.destroy();
      dropPass.destroy();
      probeDone?.([]);
    },
  };
}
