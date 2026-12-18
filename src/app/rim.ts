import type { Finger } from '../gfx/field';
import { stepSpring, type SpringState } from '../gfx/spring';
import { REDUCED_MOTION } from '../gfx/tiers';

/** DOM controls catch light (every button of the one glass, theme.css); the composer field still stretches its liquid surface. */
const TARGETS = '[data-rim], .glass, .btn, .chip, .seg > *';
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

/** A broad response across the whole surface, fading smoothly before the next button. */
export function surfaceLight(pointer: Point, centre: Point, radius: number): Rim {
  const x = (pointer.x - centre.x) / radius;
  const y = (pointer.y - centre.y) / radius;
  const distance = Math.hypot(x, y);
  if (radius <= 0 || distance >= 1.4) return REST;
  const t = Math.min(1, (1.4 - distance) / 0.6);
  const norm = Math.max(1, distance);
  return { ux: x / norm, uy: y / norm, amount: t * t * (3 - 2 * t), width: 0 };
}

/**
 * A round control's centre and radius for the pointer, from its rest box: a pill is the
 * bead stretched along its long axis, so the centre is the nearest point on that axis and
 * the radius half its short side; the light then bulges from the pill's nearest edge.
 */
export function capsule(pointer: Point, centre: Point, width: number, height: number): { centre: Point; radius: number } {
  const radius = Math.min(width, height) / 2;
  const along = (d: number, half: number): number => Math.max(-half, Math.min(half, d));
  return {
    centre: { x: centre.x + along(pointer.x - centre.x, width / 2 - radius), y: centre.y + along(pointer.y - centre.y, height / 2 - radius) },
    radius,
  };
}

interface Live {
  params: RimParams;
  /** The light's centre from the box centre, px: kept while the light fades out. */
  ox: number;
  oy: number;
  amount: number;
  vel: number;
  x: SpringState;
  y: SpringState;
  /** The last pull's shape: the release springs back along it. */
  shape: Rim;
  light: SpringState;
}

/** Installs the document-level pointer watch once; returns its teardown. Touch, reduced motion and the static tier get nothing. */
export function installRim(isStatic: () => boolean, field: RimField): () => void {
  if (!matchMedia(POINTER).matches || matchMedia(REDUCED_MOTION).matches) return () => {};
  const live = new Map<HTMLElement, Live>();
  const seen = new WeakMap<HTMLElement, RimParams>();
  let met = 0;
  /** The field shows fingers: the next frame without any clears them. */
  let pulling = false;
  let pointer: Point | null = null;
  let raf = 0;
  let last = 0;


  const paramsOf = (el: HTMLElement): RimParams => {
    let p = seen.get(el);
    if (!p) seen.set(el, (p = paramsFor(met++)));
    return p;
  };

  /** Centre and radius on screen for the pointer `at`: the pool under a field control, else the element's box as a capsule. */
  const geometry = (el: HTMLElement, at: Point | null): { centre: Point; radius: number; box: Point } | null => {
    const r = el.getBoundingClientRect();
    const box = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const own = el.dataset.rim;
    if (own === 'field') {
      const pool = field.pool(box.x, box.y);
      return pool && { centre: pool, radius: pool.r, box };
    }
    if (own) return { centre: box, radius: Number(own), box };
    // The rest size keeps the hit calculation independent of the animated scale.
    return { ...capsule(at ?? box, box, el.offsetWidth, el.offsetHeight), box };
  };

  /** A disabled control, or one held by a drag, keeps its rim. */
  const quiet = (el: HTMLElement): boolean => el.closest('button:disabled, [data-rim-hold]') !== null;

  function drop(el: HTMLElement): void {
    if (el.dataset.rim !== 'field') {
      el.style.scale = '';
      for (const key of ['--shine-x', '--shine-y', '--shine']) el.style.removeProperty(key);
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
        const g = geometry(el, pointer);
        if (!g) continue;
        const params = paramsOf(el);
        const want = el.dataset.rim === 'field'
          ? rimOffset(pointer!, g.centre, g.radius, params)
          : surfaceLight(pointer!, g.centre, g.radius);
        if (want.amount > 0) {
          live.set(el, { params, ox: 0, oy: 0, amount: 0, vel: 0, x: { x: 0, v: 0 }, y: { x: 0, v: 0 }, shape: want, light: { x: 0, v: 0 } });
        }
      }
    }
    const fingers: Finger[] = [];
    let moving = false;
    for (const [el, s] of live) {
      const g = el.isConnected ? geometry(el, off ? null : pointer) : null;
      if (!g) {
        drop(el);
        continue;
      }
      const at = off || quiet(el) || !g.radius ? null : pointer;
      if (el.dataset.rim !== 'field') {
        const want = at ? surfaceLight(at, g.centre, g.radius) : REST;
        const steps = Math.ceil(dt * 240);
        // Light tracks the pointer without overshoot. Only the surface rebounds on exit.
        for (let i = 0; i < steps; i++) {
          stepSpring(s.x, want.ux * want.amount, 900, 56, dt / steps);
          stepSpring(s.y, want.uy * want.amount, 900, 56, dt / steps);
          stepSpring(s.light, want.amount, 480, want.amount ? 38 : 20, dt / steps);
        }
        const { x, y, light } = s;
        const active = Math.hypot(x.v, y.v, light.v) > 0.025 ||
          Math.hypot(x.x - want.ux * want.amount, y.x - want.uy * want.amount, light.x - want.amount) > 0.002;
        if (!active && !want.amount) {
          drop(el);
          continue;
        }
        moving ||= active;
        if (at) {
          s.ox = g.centre.x - g.box.x;
          s.oy = g.centre.y - g.box.y;
        }
        // A pill grows by the same pixels as a bead of its height, and its light sits over its nearest cap.
        const swell = 0.035 * light.x;
        const stretch = 0.035 * (x.x ** 2 - y.x ** 2);
        const side = 2 * g.radius;
        el.style.scale = `${1 + ((swell + stretch) * side) / (el.offsetWidth || side)} ${1 + ((swell - stretch) * side) / (el.offsetHeight || side)}`;
        el.style.setProperty('--shine-x', `${s.ox + x.x * 0.52 * g.radius}px`);
        el.style.setProperty('--shine-y', `${s.oy + y.x * 0.52 * g.radius}px`);
        el.style.setProperty('--shine', String(Math.max(0, light.x)));
        continue;
      }
      const want = at ? rimOffset(at, g.centre, g.radius, s.params) : REST;
      if (want.amount > 0) s.shape = want;
      // About 350 ms to the first return, one visible overshoot.
      const k = 320 * s.params.spring;
      s.vel += (k * (want.amount - s.amount) - 2 * 0.35 * Math.sqrt(k) * s.vel) * dt;
      s.amount += s.vel * dt;
      if (want.amount === 0 && Math.abs(s.amount) < 0.05 && Math.abs(s.vel) < 0.5) {
        drop(el);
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
    for (const el of live.keys()) drop(el);
    field.show([]);

  };
}
