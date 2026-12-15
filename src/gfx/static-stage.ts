import { backdropColors } from './backdrop';
import { toCss, type Rgb } from './color';
import { dropTint, hitsDrop, type DropParams, type DropPlacement } from './drop-params';
import type { Stage } from './stage';

/**
 * The `static` tier: no WebGL or reduced motion. Canvas2D draws a still backdrop and a
 * drop of layered gradients, redrawn only when something changes; a press shows as a
 * held squash, without animation.
 */
export function createStaticStage(
  canvas: HTMLCanvasElement,
  initialParams: DropParams,
  initialPlace: DropPlacement,
): Stage {
  const ctx = canvas.getContext('2d')!;
  const colors = backdropColors();
  let params = initialParams;
  let place = initialPlace;
  let pressed = false;
  let queued = 0;

  const draw = (): void => {
    queued = 0;
    const scale = Math.min(devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(canvas.clientWidth * scale));
    const h = Math.max(1, Math.round(canvas.clientHeight * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawBackdrop(ctx, canvas.clientWidth, canvas.clientHeight, colors.ink, colors.fields);
    if (place.visible) drawDrop(ctx, place, params, pressed, scale);
  };
  const redraw = (): void => {
    queued ||= requestAnimationFrame(draw);
  };
  const observer = new ResizeObserver(redraw);
  observer.observe(canvas);
  redraw();

  return {
    tier: 'static',
    setParams(next) {
      params = next;
      redraw();
    },
    place(next) {
      place = next;
      redraw();
    },
    pointerMove() {},
    pointerLeave() {},
    pressAt(x, y) {
      if (!hitsDrop(place, params.radius, x, y)) return false;
      pressed = true;
      redraw();
      return true;
    },
    release() {
      if (!pressed) return;
      pressed = false;
      redraw();
    },
    fps: () => 0,
    retier: () => false,
    probe: () => Promise.resolve([]),
    destroy() {
      cancelAnimationFrame(queued);
      observer.disconnect();
    },
  };
}

/** Fixed spots of the color fields, as fractions of the viewport. */
const FIELD_SPOTS: readonly [number, number, number][] = [
  [0.2, 0.25, 0.55],
  [0.85, 0.3, 0.5],
  [0.55, 0.7, 0.6],
  [0.1, 0.85, 0.45],
  [0.8, 0.9, 0.4],
];

function drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, ink: Rgb, fields: Rgb[]): void {
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, toCss(ink.map((c) => c * 1.2) as Rgb));
  base.addColorStop(1, toCss(ink.map((c) => c * 0.8) as Rgb));
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const span = Math.max(w, h);
  fields.forEach((rgb, i) => {
    const [fx, fy, fr] = FIELD_SPOTS[i % FIELD_SPOTS.length]!;
    const g = ctx.createRadialGradient(fx * w, fy * h, 0, fx * w, fy * h, fr * span);
    g.addColorStop(0, toCss(rgb, 0.6));
    g.addColorStop(1, toCss(rgb, 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
}

function ellipse(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
}

function drawDrop(
  ctx: CanvasRenderingContext2D,
  place: DropPlacement,
  params: DropParams,
  pressed: boolean,
  scale: number,
): void {
  const { x, y } = place;
  const r = params.radius;
  const rx = r * (pressed ? 1.1 : 1);
  const ry = r * (pressed ? 0.88 : 1) * (1 - params.flatten * 0.25);
  const cy = y + r - ry; // flattened drops keep their base on the same line
  const tint = dropTint(params.tintHue);
  const a = params.tintAmount;

  // Soft shadow away from the top-left light.
  ctx.save();
  ctx.translate(x + r * 0.1, cy + r * 0.18);
  ctx.scale(1, ry / rx);
  const shadow = ctx.createRadialGradient(0, 0, rx * 0.6, 0, 0, rx * 1.5);
  shadow.addColorStop(0, 'rgb(0 0 0 / 0.22)');
  shadow.addColorStop(1, 'rgb(0 0 0 / 0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4);
  ctx.restore();

  ctx.save();
  ellipse(ctx, x, cy, rx, ry);
  ctx.clip();
  // Fake refraction: the backdrop around the drop, minified and flipped like a lens does.
  const src = r * 2.2 * scale;
  ctx.save();
  ctx.translate(x, cy);
  ctx.scale(-1, -1);
  ctx.globalAlpha = 1;
  ctx.drawImage(ctx.canvas, x * scale - src, cy * scale - src, src * 2, src * 2, -rx, -ry, rx * 2, ry * 2);
  ctx.restore();
  ctx.translate(x, cy);
  ctx.scale(1, ry / rx);
  // Body: a thin tint film, the darker band inside the rim and a pale rim.
  const body = ctx.createRadialGradient(-rx * 0.15, -rx * 0.2, 0, 0, 0, rx);
  body.addColorStop(0, toCss(tint, a * 0.15));
  body.addColorStop(0.72, toCss(tint, 0.04 + a * 0.2));
  body.addColorStop(0.9, 'rgb(8 10 20 / 0.1)');
  body.addColorStop(0.975, 'rgb(200 215 240 / 0.55)');
  body.addColorStop(1, 'rgb(235 242 255 / 0.85)');
  ctx.fillStyle = body;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  // Inner caustic on the side away from the light.
  const caustic = ctx.createRadialGradient(rx * 0.42, rx * 0.5, 0, rx * 0.42, rx * 0.5, rx * 0.55);
  caustic.addColorStop(0, toCss(tint, 0.2 + a * 0.3));
  caustic.addColorStop(1, toCss(tint, 0));
  ctx.fillStyle = caustic;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();

  highlight(ctx, x - rx * 0.36, cy - ry * 0.43, rx * 0.25, ry * 0.12, -0.72, 0.85);
  highlight(ctx, x + rx * 0.4, cy + ry * 0.5, rx * 0.3, ry * 0.1, -0.62, 0.22);
}

function highlight(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rot: number,
  alpha: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.scale(1, ry / rx);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgb(255 255 255 / ${alpha})`);
  g.addColorStop(0.7, `rgb(255 255 255 / ${alpha * 0.85})`);
  g.addColorStop(1, 'rgb(255 255 255 / 0)');
  ctx.fillStyle = g;
  ellipse(ctx, 0, 0, rx, rx);
  ctx.fill();
  ctx.restore();
}
