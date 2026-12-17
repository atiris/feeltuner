import type { Finger } from '../gfx/field';
import { stepSpring, type SpringState } from '../gfx/spring';
import { REDUCED_MOTION } from '../gfx/tiers';

/**
 * The soap-bubble hover (`.specify/liquid-interaction.md`): the rim of a bead or a feeling
 * drop stretches toward a near mouse pointer and lets go with one damped wobble; the
 * control itself never moves. A DOM target carries `data-rim` (its visual radius in px,
 * or empty for half its box) and is warped by an SVG displacement filter, so its gloss,
 * rim line and shade follow the outline. `data-rim="field"` marks a control over a pool
 * of the WebGL field: there the pull is a finger merged into that pool by the shader.
 */
const TARGETS = '[data-rim]';
const POINTER = '(hover: hover) and (pointer: fine)';
/** Largest bulge, as a share of the radius. */
export const RIM_MAX = 0.12;

export interface RimParams {
  /** Reach from the centre, in radii (1.3-1.7). */
  reach: number;
  /** Bulge strength (0.8-1). */
  pull: number;
  /** Spring stiffness factor (0.8-1.2). */
  spring: number;
}

/** A bulge of `amount` px toward the unit direction (ux, uy), `width` px wide at its base; zero amount is rest. */
export interface Rim {
  ux: number;
  uy: number;
  amount: number;
  width: number;
}

interface Point {
  x: number;
  y: number;
}

export const REST: Rim = { ux: 0, uy: 0, amount: 0, width: 0 };

/**
 * The bulge a pointer draws from a round control: strongest with the pointer at the rim,
 * fading out toward the reach and toward the centre (where there is no direction), broad
 * from afar and a narrow neck up close.
 */
export function rimOffset(pointer: Point, centre: Point, radius: number, p: RimParams): Rim {
  const dx = pointer.x - centre.x;
  const dy = pointer.y - centre.y;
  const dist = Math.hypot(dx, dy);
  const reach = radius * p.reach;
  const core = radius * 0.2;
  if (radius <= 0 || dist >= reach || dist <= core) return REST;
  const near = dist > radius ? 1 - (dist - radius) / (reach - radius) : (dist - core) / (radius - core);
  const s = near * near * (3 - 2 * near);
  return { ux: dx / dist, uy: dy / dist, amount: radius * RIM_MAX * p.pull * s, width: radius * (0.9 - 0.45 * s) };
}

/** Stable per-control randomness: a hash of the order in which controls were first met. */
function paramsFor(n: number): RimParams {
  const r = (salt: number): number => {
    const v = Math.sin((n + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return { reach: 1.3 + 0.4 * r(1), pull: 0.8 + 0.2 * r(2), spring: 0.8 + 0.4 * r(3) };
}

/** The field the `data-rim="field"` controls sit over. */
export interface RimField {
  /** The pool under a control's centre, CSS px. */
  pool(x: number, y: number): { x: number; y: number; r: number } | null;
  /** Shows these fingers on the field (empty: none). */
  show(fingers: Finger[]): void;
}

const NS = 'http://www.w3.org/2000/svg';
/** The falloff of a push: full in the middle, gone at the edge. */
const SPOT =
  'data:image/svg+xml,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2 2"><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".5" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><circle cx="1" cy="1" r="1" fill="url(#g)"/></svg>',
  );

/** One element's displacement filter: the map pushes the pixels around the rim spot outward. */
interface Warp {
  filter: SVGFilterElement;
  dir: SVGFEFloodElement;
  spot: SVGFEImageElement;
  map: SVGFEDisplacementMapElement;
}

interface Live {
  params: RimParams;
  amount: number;
  vel: number;
  x: SpringState;
  y: SpringState;
  /** The last pull's shape: the release springs back along it. */
  shape: Rim;
  warp: Warp | null;
}

/** Installs the document-level pointer watch once; returns its teardown. Touch, reduced motion and the static tier get nothing. */
export function installRim(isStatic: () => boolean, field: RimField): () => void {
  if (!matchMedia(POINTER).matches || matchMedia(REDUCED_MOTION).matches) return () => {};
  const live = new Map<HTMLElement, Live>();
  const seen = new WeakMap<HTMLElement, RimParams>();
  let met = 0;
  let made = 0;
  /** The field shows fingers: the next frame without any clears them. */
  let pulling = false;
  let pointer: Point | null = null;
  let raf = 0;
  let last = 0;
  const host = document.createElementNS(NS, 'svg');
  host.setAttribute('aria-hidden', 'true');
  host.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  document.body.append(host);

  const paramsOf = (el: HTMLElement): RimParams => {
    let p = seen.get(el);
    if (!p) seen.set(el, (p = paramsFor(met++)));
    return p;
  };

  /** Centre and radius on screen: the pool under a field control, else the element's box. */
  const geometry = (el: HTMLElement): { centre: Point; radius: number } | null => {
    const r = el.getBoundingClientRect();
    const centre = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const own = el.dataset.rim;
    if (own === 'field') {
      const pool = field.pool(centre.x, centre.y);
      return pool && { centre: pool, radius: pool.r };
    }
    // The box is scaled by any breathing of a parent; the drawn radius follows it.
    const scale = el.offsetWidth ? r.width / el.offsetWidth : 1;
    return { centre, radius: (own ? Number(own) : Math.min(el.offsetWidth, el.offsetHeight) / 2) * scale };
  };

  /** A disabled control, or one held by a drag, keeps its rim. */
  const quiet = (el: HTMLElement): boolean => el.closest('button:disabled, [data-rim-hold]') !== null;

  function makeWarp(el: HTMLElement): Warp {
    const filter = document.createElementNS(NS, 'filter');
    filter.id = `rim-${made++}`;
    filter.setAttribute('filterUnits', 'userSpaceOnUse');
    filter.setAttribute('primitiveUnits', 'userSpaceOnUse');
    filter.setAttribute('color-interpolation-filters', 'sRGB');
    const part = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string>): SVGElementTagNameMap[K] => {
      const node = document.createElementNS(NS, tag);
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
      filter.append(node);
      return node;
    };
    const dir = part('feFlood', { result: 'dir' });
    const spot = part('feImage', { href: SPOT, preserveAspectRatio: 'none', result: 'spot' });
    part('feComposite', { in: 'dir', in2: 'spot', operator: 'in', result: 'push' });
    part('feFlood', { 'flood-color': 'rgb(128,128,128)', result: 'flat' });
    part('feComposite', { in: 'push', in2: 'flat', operator: 'over', result: 'map' });
    const map = part('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', xChannelSelector: 'R', yChannelSelector: 'G' });
    host.append(filter);
    el.style.filter = `url(#${filter.id})`;
    return { filter, dir, spot, map };
  }

  /** Puts the bulge into the element's own (untransformed) box, in CSS px. */
  function drawWarp(el: HTMLElement, w: Warp, shape: Rim, amount: number): void {
    const width = el.offsetWidth;
    const height = el.offsetHeight;
    const own = el.dataset.rim;
    const radius = own ? Number(own) : Math.min(width, height) / 2;
    // Room for the bulge and the element's own shadows and glow.
    const pad = radius + 24;
    w.filter.setAttribute('x', String(-pad));
    w.filter.setAttribute('y', String(-pad));
    w.filter.setAttribute('width', String(width + 2 * pad));
    w.filter.setAttribute('height', String(height + 2 * pad));
    const cx = width / 2 + shape.ux * radius;
    const cy = height / 2 + shape.uy * radius;
    w.spot.setAttribute('x', (cx - shape.width).toFixed(2));
    w.spot.setAttribute('y', (cy - shape.width).toFixed(2));
    w.spot.setAttribute('width', (2 * shape.width).toFixed(2));
    w.spot.setAttribute('height', (2 * shape.width).toFixed(2));
    // A map value below the middle samples from further in: the paint there moves outward.
    const channel = (u: number): number => Math.round(255 * (0.5 - 0.5 * u));
    w.dir.setAttribute('flood-color', `rgb(${channel(shape.ux)},${channel(shape.uy)},128)`);
    w.map.setAttribute('scale', (2 * amount).toFixed(2));
  }

  function drop(el: HTMLElement, s: Live): void {
    if (s.warp) {
      s.warp.filter.remove();
      el.style.filter = '';
    }
    live.delete(el);
  }

  function step(time: number): void {
    raf = 0;
    const dt = Math.max(0.001, Math.min(0.032, (time - last) / 1000 || 0.016));
    last = time;
    const off = isStatic() || pointer === null;
    if (!off) {
      for (const el of document.querySelectorAll<HTMLElement>(TARGETS)) {
        if (live.has(el) || quiet(el)) continue;
        const g = geometry(el);
        if (!g) continue;
        const params = paramsOf(el);
        const want = rimOffset(pointer!, g.centre, g.radius, params);
        if (want.amount > 0) live.set(el, { params, amount: 0, vel: 0, x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, shape: want, warp: null });
      }
    }
    const fingers: Finger[] = [];
    let moving = false;
    for (const [el, s] of live) {
      const g = el.isConnected ? geometry(el) : null;
      if (!g) {
        drop(el, s);
        continue;
      }
      const want = off || quiet(el) ? REST : rimOffset(pointer!, g.centre, g.radius, s.params);
      if (el.dataset.rim !== 'field') {
        // Spring the displacement vector, so crossing the centre cannot flip a bulge.
        const k = 520 * s.params.spring;
        const c = (want.amount ? 1.55 : 0.93) * Math.sqrt(k);
        const steps = Math.ceil(dt * 240);
        for (let i = 0; i < steps; i++) {
          stepSpring(s.x, want.ux * want.amount, k, c, dt / steps);
          stepSpring(s.y, want.uy * want.amount, k, c, dt / steps);
        }
        const length = Math.hypot(s.x.x, s.y.x);
        const active = Math.hypot(s.x.v, s.y.v) > 0.15 ||
          Math.hypot(s.x.x - want.ux * want.amount, s.y.x - want.uy * want.amount) > 0.015;
        if (!active && !want.amount) {
          drop(el, s);
          continue;
        }
        moving ||= active;
        const direction = length || 1;
        s.warp ??= makeWarp(el);
        drawWarp(el, s.warp, { ux: s.x.x / direction, uy: s.y.x / direction, amount: length, width: g.radius * 0.86 }, length);
        continue;
      }
      if (want.amount > 0) s.shape = want;
      // About 350 ms to the first return, one visible overshoot.
      const k = 320 * s.params.spring;
      s.vel += (k * (want.amount - s.amount) - 2 * 0.35 * Math.sqrt(k) * s.vel) * dt;
      s.amount += s.vel * dt;
      if (want.amount === 0 && Math.abs(s.amount) < 0.05 && Math.abs(s.vel) < 0.5) {
        drop(el, s);
        continue;
      }
      moving = true;
      if (s.amount > 0) {
        const at = g.radius + s.amount - s.shape.width;
        fingers.push({ x: g.centre.x + s.shape.ux * at, y: g.centre.y + s.shape.uy * at, r: s.shape.width });
      }
    }
    if (fingers.length || pulling) field.show(fingers);
    pulling = fingers.length > 0;
    if (moving) raf = requestAnimationFrame(step);
  }

  const wake = (): void => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  };
  const move = (e: PointerEvent): void => {
    if (e.pointerType === 'touch') return;
    pointer = { x: e.clientX, y: e.clientY };
    wake();
  };
  const leave = (): void => {
    pointer = null;
    wake();
  };

  document.addEventListener('pointermove', move, { passive: true });
  document.documentElement.addEventListener('pointerleave', leave);
  window.addEventListener('blur', leave);
  window.addEventListener('scroll', leave, true);
  return () => {
    document.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', leave);
    window.removeEventListener('blur', leave);
    window.removeEventListener('scroll', leave, true);
    cancelAnimationFrame(raf);
    for (const [el, s] of live) drop(el, s);
    field.show([]);
    host.remove();
  };
}
