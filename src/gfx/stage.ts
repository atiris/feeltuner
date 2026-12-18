import { Backdrop, backdropColors, mixColors, type BackdropColors, type Palette } from './backdrop';
import { oklabToSrgb, type Lab, type Rgb } from './color';
import { DropPass } from './drop';
import { hitsDrop, type DropParams, type DropPlacement } from './drop-params';
import { WATER, type Field } from './field';
import { FieldPass } from './field-pass';
import {
  RenderLoop,
  bindTarget,
  createContext,
  deleteTarget,
  ensureTarget,
  resizeCanvas,
  type FrameDemand,
  type Target,
} from './gl';
import { DropBody } from './spring';
import { Swirl } from './swirl';
import { REDUCED_MOTION, type Tier } from './tiers';

/** Balls the field may hold per tier: `low` draws fewer. */
export const fieldCapacity = (tier: Tier): number => (tier === 'low' ? 32 : 64);

/** The two dye colors of a swirl: the liquid's color and a brighter wash of it. */
export function swirlColors(lab: Lab): [Rgb, Rgb] {
  return [oklabToSrgb(lab), oklabToSrgb([Math.min(lab[0] + 0.12, 0.95), lab[1] * 0.7, lab[2] * 0.7])];
}

/**
 * The render layer behind the UI: backdrop, liquid field and drop, in whichever tier the
 * device runs. The field itself lives outside, so it survives a change of tier.
 */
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
  /** The theme's liquid: a short fade to it, at once under reduced motion. */
  setPalette(palette: Palette): void;
  /** The tilt vector in [-1, 1]^2 (right and down positive): where the backdrop's sheen lies. */
  setTilt(x: number, y: number): void;
  /** The field was edited (pools added, dragged, joined, split): show it. */
  touchField(): void;
  /** Tap on empty space at (x, y): a ripple and droplets (a CSS ripple on `static`). */
  spill(x: number, y: number): void;
  /** A save at (x, y) pours into the drop, which swirls when the droplets arrive. */
  pour(x: number, y: number, lab: Lab): void;
  /** A big moment at (x, y): a fluid swirl on `high`, a ripple on the other tiers. */
  swirl(x: number, y: number, lab?: Lab): void;
  /** Frames drawn per second, 0 when nothing animates. */
  fps(): number;
  /** Switches between `high` and `low` in place; false when the stage cannot. */
  retier(tier: Tier): boolean;
  /** Times the next `frames` frames in ms (keeps the loop busy meanwhile). */
  probe(frames: number): Promise<number[]>;
  destroy(): void;
}

/** How long a pour takes to reach the drop (see `POUR_LIFE`). */
const POUR_ARRIVE_MS = 350;

/** How long the liquid fades from one theme to the next. */
const PALETTE_FADE_S = 0.6;

/** After this long without input the ambient drift and breathing pause to save power. */
const IDLE_AFTER_MS = 45_000;

const pixelScale = (tier: Tier): number => Math.min(devicePixelRatio || 1, 2) * (tier === 'low' ? 0.5 : 1);

/** The WebGL2 stage, or null when the device has no WebGL2 or the shaders fail. */
export function createGlStage(
  canvas: HTMLCanvasElement,
  initialTier: 'high' | 'low',
  initialParams: DropParams,
  initialPlace: DropPlacement,
  initialPalette: Palette,
  field: Field,
  foreground?: () => HTMLCanvasElement | undefined,
): Stage | null {
  const gl = createContext(canvas);
  if (!gl) return null;

  let tier: Tier = initialTier;
  field.capacity = fieldCapacity(tier);
  let params = initialParams;
  let place = initialPlace;
  let time = 0;
  let lastInput = performance.now();
  let probeTimes: number[] = [];
  let probeLeft = 0;
  let probeLast = 0;
  let probeDone: ((ms: number[]) => void) | null = null;
  const body = new DropBody({ wobble: params.wobble, arousal: params.arousal, leanRange: 18, leanMax: 0.09 });
  let backdrop: Backdrop;
  let dropPass: DropPass;
  let fieldPass: FieldPass;
  let swirl: Swirl;
  let scene: Target | null = null;
  let pourTimer = 0;
  let arrival: { color: Rgb; start: number } | null = null;
  let wanderTime = 0;
  let palette = initialPalette;
  /** The look a theme change fades from, and when the fade began (stage seconds). */
  let fade: { from: BackdropColors; start: number } | null = null;
  const sheen = { x: 0, y: 0 };
  const still = matchMedia(REDUCED_MOTION);
  const colorsAt = (): BackdropColors => {
    const next = backdropColors(wanderTime, palette);
    const k = fade ? (time - fade.start) / PALETTE_FADE_S : 1;
    if (!fade || k >= 1) {
      fade = null;
      return next;
    }
    return mixColors(fade.from, next, k * k * (3 - 2 * k));
  };

  const build = (): void => {
    scene = null;
    backdrop = new Backdrop(gl);
    dropPass = new DropPass(gl);
    fieldPass = new FieldPass(gl);
    swirl = new Swirl(gl);
  };

  /** Canvas px (y up) and radius of a big moment at a point in CSS px. */
  const startSwirl = (x: number, y: number, r: number, lab: Lab): void => {
    const scale = canvas.width / Math.max(canvas.clientWidth, 1);
    swirl.start(x * scale, canvas.height - y * scale, Math.max(r * 1.6, 90) * scale, swirlColors(lab));
  };
  const bigMoment = (x: number, y: number, r: number, lab: Lab): void => {
    if (tier === 'high') startSwirl(x, y, r, lab);
    else field.ripple(x, y);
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
    const { width, height } = canvas;
    const px = width / canvas.clientWidth;
    time += dt;
    // The backdrop's colors hold still under reduced motion (a forced tier ignores it).
    if (!still.matches) wanderTime += dt;
    body.step(dt);
    field.step(dt);
    for (const e of field.drain()) bigMoment(e.x, e.y, e.r, e.lab);
    const colors = colorsAt();
    dropPass.light = fieldPass.light = colors.light;
    const back = backdrop.render(width, height, time, colors, sheen.x, sheen.y);
    const layer = place.visible && foreground?.();
    if (place.forming !== undefined && !layer) {
      // Draw the gathering once, with the same glass shader as the dock.
      bindTarget(gl, null, canvas);
      dropPass.render(back, width, height, px, place, params, body.shape(), 0, wanderTime, undefined, field.pools);
    } else {
      const dye = swirl.step(dt, width, height);
      scene = ensureTarget(gl, scene, width, height);
      bindTarget(gl, scene);
      fieldPass.render(back, dye, swirl.amount(), width, height, px, time, field);
      bindTarget(gl, null, canvas);
      if (layer) {
        // Render only Misty's transparent tile, then present the untouched liquid behind the UI.
        // Keep the rim sharp even when the background runs at half resolution.
        const tileScale = Math.max(1, px);
        const size = Math.min(width, height, Math.round(Math.max(params.radius * 2.2, 48) * 1.5 * tileScale));
        if (layer.width !== size || layer.height !== size) layer.width = layer.height = size;
        gl.viewport(0, 0, size, size);
        const elapsed = arrival ? (time - arrival.start) / 0.95 : 1;
        if (elapsed >= 1) arrival = null;
        const absorb = arrival ? {
          color: arrival.color,
          strength: Math.min(1, elapsed * 8) * (1 - elapsed) ** 2,
        } : undefined;
        dropPass.render(scene.tex, width * tileScale / px, height * tileScale / px,
          tileScale, place, params, body.shape(), size, wanderTime, absorb);
        const ctx = layer.getContext('2d')!;
        ctx.globalCompositeOperation = 'copy';
        ctx.drawImage(canvas, 0, height - size, size, size, 0, 0, size, size);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, scene.fbo);
        gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
        gl.viewport(0, 0, width, height);
      } else {
        dropPass.render(scene.tex, width, height, px, place, params, body.shape());
      }
    }

    if (probeLeft > 0) {
      if (probeLast) probeTimes.push(now - probeLast);
      probeLast = now;
      if (--probeLeft === 0) {
        probeDone?.(probeTimes);
        probeDone = null;
      }
      return 'busy';
    }
    if ((layer && arrival) || body.moving || field.moving || swirl.active) return 'busy';
    return now - lastInput <= IDLE_AFTER_MS ? 'ambient' : 'idle';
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
    setPalette(next) {
      fade = still.matches ? null : { from: colorsAt(), start: time };
      palette = next;
      touched();
    },
    setTilt(x, y) {
      sheen.x = x;
      sheen.y = y;
      touched();
    },
    touchField: touched,
    spill(x, y) {
      field.spill(x, y);
      touched();
    },
    pour(x, y, lab) {
      if (!place.visible) {
        field.spill(x, y);
        touched();
        return;
      }
      field.pour(x, y, place.x, place.y, lab);
      clearTimeout(pourTimer);
      pourTimer = window.setTimeout(() => {
        if (foreground?.()) arrival = { color: oklabToSrgb(lab), start: time };
        bigMoment(place.x, place.y, params.radius, lab);
        touched();
      }, POUR_ARRIVE_MS);
      touched();
    },
    swirl(x, y, lab) {
      const near = field.nearest(x, y, 200);
      bigMoment(x, y, near?.r ?? 60, lab ?? near?.lab ?? WATER);
      touched();
    },
    fps: () => loop.fps,
    retier(next) {
      if (next === 'static') return false;
      tier = next;
      field.capacity = fieldCapacity(tier);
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
      clearTimeout(pourTimer);
      loop.destroy();
      observer.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', onRestored);
      backdrop.destroy();
      dropPass.destroy();
      fieldPass.destroy();
      swirl.destroy();
      if (scene) deleteTarget(gl, scene);
      probeDone?.([]);
    },
  };
}
