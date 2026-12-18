import { backdropColors, SHEEN_RADIUS, sheenSpot, type BackdropColors, type Palette } from './backdrop';
import { oklabToSrgb, toCss, type Rgb } from './color';
import { dropTint, hitsDrop, type DropParams, type DropPlacement } from './drop-params';
import { BLEND, sampleField, type Field } from './field';
import { fieldCapacity, type Stage } from './stage';
import { REDUCED_MOTION } from './tiers';
import { DUR, EASE } from './motion';

/**
 * The `static` tier: no WebGL or reduced motion. Canvas2D draws a still backdrop, the
 * field's pools and a drop of layered gradients, redrawn only when something changes.
 * The field jumps to its resting state instead of animating; a press shows as a held
 * squash, a tap as a short CSS ripple.
 */
export function createStaticStage(
  canvas: HTMLCanvasElement,
  initialParams: DropParams,
  initialPlace: DropPlacement,
  initialPalette: Palette,
  field: Field,
  foreground?: () => HTMLCanvasElement | undefined,
): Stage {
  const ctx = canvas.getContext('2d')!;
  const pools = document.createElement('canvas');
  field.capacity = fieldCapacity('static');
  // No droplets on this tier: drop any a faster tier left in flight.
  for (const b of field.balls.filter((b) => b.life)) field.remove(b.id);
  let colors = backdropColors(0, initialPalette);
  let params = initialParams;
  let place = initialPlace;
  let pressed = false;
  let queued = 0;
  let sheen = sheenSpot(0, 0);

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
    drawBackdrop(ctx, canvas.clientWidth, canvas.clientHeight, colors, sheen);
    field.settle();
    field.drain();
    if (field.shown.length) drawPools(ctx, pools, field, canvas.clientWidth, canvas.clientHeight);
    if (!place.visible) return;
    const layer = foreground?.();
    if (!layer) return drawDrop(ctx, place, params, pressed, scale, colors.light);
    const size = Math.round(Math.max(params.radius * 2.2, 48) * 1.5 * scale);
    if (layer.width !== size || layer.height !== size) layer.width = layer.height = size;
    const front = layer.getContext('2d')!;
    front.resetTransform();
    front.clearRect(0, 0, size, size);
    front.setTransform(scale, 0, 0, scale, size / 2 - place.x * scale, size / 2 - place.y * scale);
    drawDrop(front, place, params, pressed, scale, colors.light, canvas);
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
    setPalette(next) {
      colors = backdropColors(0, next);
      redraw();
    },
    setTilt(x, y) {
      sheen = sheenSpot(x, y);
      redraw();
    },
    touchField: redraw,
    spill: (x, y) => cssRipple(canvas, x, y),
    pour: (x, y) => (place.visible ? cssRipple(canvas, place.x, place.y) : cssRipple(canvas, x, y)),
    swirl: (x, y) => cssRipple(canvas, x, y),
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

function drawBackdrop(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  { base: ink, fields, lift, sheen: [sr, sg, sb, sa] }: BackdropColors,
  sheen: { x: number; y: number },
): void {
  const base = ctx.createLinearGradient(0, 0, 0, h);
  base.addColorStop(0, toCss(ink.map((c) => Math.min(c * lift, 1)) as Rgb));
  base.addColorStop(1, toCss(ink));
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
  const sx = sheen.x * w;
  const sy = sheen.y * h;
  const light = ctx.createRadialGradient(sx, sy, 0, sx, sy, SHEEN_RADIUS * Math.max(w, h));
  light.addColorStop(0, toCss([sr, sg, sb], sa * 1.4));
  light.addColorStop(1, toCss([sr, sg, sb], 0));
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
}

/** CSS px per cell of the CPU-sampled field; smoothing on the upscale keeps edges soft. */
const CELL = 4;
const RIM = 26;
/** Toward the light (top left), y down, as in the shaders. */
const LIGHT_DIR = [-0.59, -0.81] as const;

/**
 * Pools on the CPU, with the shader's math (`sampleField`): a quarter-resolution image
 * of the smooth-min field, OKLab-mixed and lit at the rim, scaled up with smoothing.
 */
function drawPools(ctx: CanvasRenderingContext2D, buf: HTMLCanvasElement, field: Field, w: number, h: number): void {
  const gw = Math.ceil(w / CELL);
  const gh = Math.ceil(h / CELL);
  if (buf.width !== gw || buf.height !== gh) {
    buf.width = gw;
    buf.height = gh;
  }
  const bctx = buf.getContext('2d')!;
  const img = bctx.createImageData(gw, gh);
  const reach = BLEND;
  const balls = field.shown;
  const x0 = Math.max(0, Math.floor((Math.min(...balls.map((b) => b.x - b.r)) - reach) / CELL));
  const x1 = Math.min(gw, Math.ceil((Math.max(...balls.map((b) => b.x + b.r)) + reach) / CELL));
  const y0 = Math.max(0, Math.floor((Math.min(...balls.map((b) => b.y - b.r)) - reach) / CELL));
  const y1 = Math.min(gh, Math.ceil((Math.max(...balls.map((b) => b.y + b.r)) + reach) / CELL));
  for (let gy = y0; gy < y1; gy++) {
    for (let gx = x0; gx < x1; gx++) {
      const s = sampleField(balls, (gx + 0.5) * CELL, (gy + 0.5) * CELL);
      const alpha = Math.min(Math.max(0.5 - s.d / CELL, 0), 1);
      if (alpha <= 0) continue;
      const t = Math.min(Math.max(-s.d / RIM, 0), 1);
      const lit = Math.max(s.gx * LIGHT_DIR[0] + s.gy * LIGHT_DIR[1], 0);
      const shade = 0.92 + (1 - t) * (lit * 0.45 - 0.08);
      const rgb = oklabToSrgb(s.lab);
      const i = (gy * gw + gx) * 4;
      img.data[i] = Math.min(255, rgb[0] * shade * 255);
      img.data[i + 1] = Math.min(255, rgb[1] * shade * 255);
      img.data[i + 2] = Math.min(255, rgb[2] * shade * 255);
      img.data[i + 3] = alpha * 225;
    }
  }
  bctx.putImageData(img, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(buf, 0, 0, gw * CELL, gh * CELL);
}

/** A short ring at a tap, as a DOM element right above the canvas; opacity only on reduced motion. */
function cssRipple(canvas: HTMLCanvasElement, x: number, y: number): void {
  const size = 140;
  const el = document.createElement('div');
  Object.assign(el.style, {
    position: 'fixed',
    left: `${x - size / 2}px`,
    top: `${y - size / 2}px`,
    width: `${size}px`,
    height: `${size}px`,
    borderRadius: '50%',
    border: '2px solid rgb(220 235 255 / 0.6)',
    pointerEvents: 'none',
    zIndex: '0',
  });
  canvas.after(el);
  const still = matchMedia(REDUCED_MOTION).matches;
  const anim = el.animate(
    still
      ? [{ opacity: 0.7 }, { opacity: 0 }]
      : [
          { transform: 'scale(0.15)', opacity: 0.9 },
          { transform: 'scale(1)', opacity: 0 },
        ],
    { duration: still ? DUR.pour : DUR.slow, easing: EASE.out },
  );
  anim.onfinish = () => el.remove();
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
  /** 1 on a light ground: a deeper shadow carries the shape, the rim darkens. */
  ground: number,
  source?: HTMLCanvasElement,
): void {
  const { x, y } = place;
  const r = params.radius;
  const rx = r * (pressed ? 1.1 : 1);
  const ry = r * (pressed ? 0.88 : 1) * (source ? 0.98 : 1 - params.flatten * 0.25);
  const cy = y + r - ry; // flattened drops keep their base on the same line
  const tint = dropTint(params.tintHue);
  const a = params.tintAmount;

  // Misty is clear water: only a faint, short shadow away from the top-left light.
  ctx.save();
  ctx.translate(x + r * 0.03, cy + r * 0.05);
  ctx.scale(1, ry / rx);
  const shadow = ctx.createRadialGradient(0, 0, rx * 0.9, 0, 0, rx * 1.22);
  shadow.addColorStop(0, `rgb(0 0 0 / ${0.07 + 0.04 * ground})`);
  shadow.addColorStop(1, 'rgb(0 0 0 / 0)');
  ctx.fillStyle = shadow;
  ctx.fillRect(-rx * 2, -rx * 2, rx * 4, rx * 4);
  ctx.restore();

  ctx.save();
  ellipse(ctx, x, cy, rx, ry);
  ctx.clip();
  if (source) {
    ctx.drawImage(source, x * scale - rx * scale, (cy - ry) * scale, rx * 2 * scale, ry * 2 * scale,
      x - rx, cy - ry, 2 * rx, 2 * ry);
    ctx.fillStyle = 'rgb(220 240 255 / 0.28)';
    ctx.fillRect(x - rx, cy - ry, 2 * rx, 2 * ry);
    place.pigments?.forEach((color, i, colors) => {
      const angle = 2 * Math.PI * i / colors.length;
      // Still frame of the same spiral for reduced motion.
      ctx.save();
      ctx.translate(x, cy);
      ctx.rotate(-angle);
      ctx.scale(rx, ry);
      const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.96);
      wash.addColorStop(0, toCss(color, 0));
      wash.addColorStop(0.42, toCss(color, 0.28));
      wash.addColorStop(1, toCss(color, 0));
      ctx.fillStyle = wash;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(0.34, -0.66, 0.99, 0.36, -0.55, 0.78);
      ctx.bezierCurveTo(0.14, 0.4, 0.22, 0.1, 0, 0);
      ctx.fill();
      ctx.restore();
    });
  } else {
    // Fake refraction: the backdrop around the drop, minified and flipped like a lens does.
    const src = r * 2.2 * scale;
    ctx.save();
    ctx.translate(x, cy);
    ctx.scale(-1, -1);
    ctx.globalAlpha = 1;
    // The source square stays inside the canvas: a part outside would be dropped and leave
    // a visible rectangle in a drop that sits near an edge (the dock).
    const sx = Math.min(Math.max(x * scale - src, 0), ctx.canvas.width - src * 2);
    const sy = Math.min(Math.max(cy * scale - src, 0), ctx.canvas.height - src * 2);
    ctx.drawImage(ctx.canvas, sx, sy, src * 2, src * 2, -rx, -ry, rx * 2, ry * 2);
    ctx.restore();
  }
  ctx.translate(x, cy);
  ctx.scale(1, ry / rx);
  // Body: a thin tint film, the darker band inside the rim and a pale rim.
  const body = ctx.createRadialGradient(-rx * 0.15, -rx * 0.2, 0, 0, 0, rx);
  body.addColorStop(0, toCss(tint, a * 0.15));
  body.addColorStop(0.72, toCss(tint, 0.04 + a * 0.2));
  if (source) {
    body.addColorStop(1 - 1.4 / rx, 'rgb(255 255 255 / 0)');
    body.addColorStop(1, toCss(ground ? [0.65, 0.65, 0.69] : [1, 1, 1], 0.48));
  } else {
    body.addColorStop(0.9, 'rgb(8 10 20 / 0.1)');
    body.addColorStop(0.975, 'rgb(200 215 240 / 0.55)');
    body.addColorStop(1, 'rgb(235 242 255 / 0.85)');
  }
  ctx.fillStyle = body;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  // Inner caustic on the side away from the light.
  const caustic = ctx.createRadialGradient(rx * 0.42, rx * 0.5, 0, rx * 0.42, rx * 0.5, rx * 0.55);
  caustic.addColorStop(0, toCss(tint, 0.2 + a * 0.3));
  caustic.addColorStop(1, toCss(tint, 0));
  ctx.fillStyle = caustic;
  ctx.fillRect(-rx, -rx, rx * 2, rx * 2);
  ctx.restore();

  // The window crescent hugs the upper-left rim, clear of the kids-mode eyes.
  highlight(ctx, x - rx * 0.4, cy - ry * 0.68, rx * 0.22, ry * 0.06, -0.53, 0.5);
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
