import { REDUCED_MOTION } from '../gfx/tiers';

/** What leans toward the pointer: the beads of Misty's row and the feeling drops; no other control. */
const TARGETS = '.dock .bead, button[data-concept], button[data-finder-drop]:not(.need), button[data-drop]';
const SKIP = '[data-magnetic="off"], :disabled, input, canvas';
const POINTER = '(hover: hover) and (pointer: fine)';

export interface MagnetParams {
  /** Reach in element sizes (1.2-1.6). */
  reach: number;
  /** Pull strength (0.7-1.3). */
  pull: number;
  /** Spring stiffness factor (0.75-1.25). */
  spring: number;
}

export interface Magnet {
  x: number;
  y: number;
  sx: number;
  sy: number;
}

interface Point {
  x: number;
  y: number;
}
interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const REST: Magnet = { x: 0, y: 0, sx: 1, sy: 1 };

/** The pose an element wants for a pointer position: toward it and stretched along that axis; rest outside the reach. */
export function magnetOffset(pointer: Point, rect: Box, p: MagnetParams): Magnet {
  const size = Math.max(rect.width, rect.height);
  const dx = pointer.x - (rect.left + rect.width / 2);
  const dy = pointer.y - (rect.top + rect.height / 2);
  const dist = Math.hypot(dx, dy);
  const reach = size * p.reach;
  if (dist >= reach || dist === 0) return REST;
  const near = 1 - dist / reach;
  // The pull fades out over the last fifth of the size: a pointer resting on the centre has no direction, and its rounding noise would otherwise flip the pull every frame.
  const strength = near * near * (3 - 2 * near) * Math.min(1, dist / (size * 0.2));
  const max = Math.min(6, size * 0.1) * p.pull;
  const ux = dx / dist;
  const uy = dy / dist;
  return {
    x: ux * max * strength,
    y: uy * max * strength,
    sx: 1 + 0.06 * p.pull * strength * Math.abs(ux) - 0.04 * strength * Math.abs(uy),
    sy: 1 + 0.06 * p.pull * strength * Math.abs(uy) - 0.04 * strength * Math.abs(ux),
  };
}

interface Live {
  params: MagnetParams;
  now: Magnet;
  vel: Magnet;
  want: Magnet;
}

/** Stable per-element randomness: a hash of the order in which elements were first met. */
function paramsFor(n: number): MagnetParams {
  const r = (salt: number): number => {
    const v = Math.sin((n + 1) * 12.9898 + salt * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return { reach: 1.2 + 0.4 * r(1), pull: 0.7 + 0.6 * r(2), spring: 0.75 + 0.5 * r(3) };
}

/** Installs the document-level delegate once; returns its teardown. Touch, reduced motion and the static tier get nothing. */
export function installMagnetic(isStatic: () => boolean): () => void {
  if (!matchMedia(POINTER).matches || matchMedia(REDUCED_MOTION).matches) return () => {};
  const live = new Map<HTMLElement, Live>();
  const seen = new WeakMap<HTMLElement, MagnetParams>();
  let met = 0;
  let pointer: Point | null = null;
  let raf = 0;
  let last = 0;

  const paramsOf = (el: HTMLElement): MagnetParams => {
    let p = seen.get(el);
    if (!p) seen.set(el, (p = paramsFor(met++)));
    return p;
  };

  /** Own translate/scale (a stepping-aside drop) means the element is already animated: leave it. */
  const free = (el: HTMLElement): boolean => {
    const s = getComputedStyle(el);
    return s.translate === 'none' && s.scale === 'none';
  };

  /**
   * The element's box without its own lean (the scale keeps the centre), so the pull is measured
   * from where it rests: measured from the leaning box, a pointer on its centre flips the pull
   * every frame and the element never settles.
   */
  const restRect = (el: HTMLElement, now: Magnet): Box => {
    const r = el.getBoundingClientRect();
    const width = r.width / now.sx;
    const height = r.height / now.sy;
    return { left: r.left + (r.width - width) / 2 - now.x, top: r.top + (r.height - height) / 2 - now.y, width, height };
  };

  function step(time: number): void {
    raf = 0;
    const dt = Math.min(0.032, (time - last) / 1000 || 0.016);
    last = time;
    const off = isStatic() || pointer === null;
    if (!off) {
      for (const el of document.querySelectorAll<HTMLElement>(TARGETS)) {
        if (live.has(el) || el.matches(SKIP) || el.closest('[data-magnetic="off"]')) continue;
        const p = paramsOf(el);
        const want = magnetOffset(pointer!, el.getBoundingClientRect(), p);
        if (want !== REST && free(el)) live.set(el, { params: p, now: { ...REST }, vel: { x: 0, y: 0, sx: 0, sy: 0 }, want });
      }
    }
    let moving = false;
    for (const [el, s] of live) {
      if (!el.isConnected) {
        live.delete(el);
        continue;
      }
      s.want = off ? REST : magnetOffset(pointer!, restRect(el, s.now), s.params);
      const k = 260 * s.params.spring;
      const c = 2 * 0.35 * Math.sqrt(k);
      let settled = true;
      for (const key of ['x', 'y', 'sx', 'sy'] as const) {
        s.vel[key] += (k * (s.want[key] - s.now[key]) - c * s.vel[key]) * dt;
        s.now[key] += s.vel[key] * dt;
        if (Math.abs(s.vel[key]) > 0.01 || Math.abs(s.want[key] - s.now[key]) > 0.002) settled = false;
      }
      if (settled && s.want === REST) {
        el.style.translate = '';
        el.style.scale = '';
        live.delete(el);
        continue;
      }
      el.style.translate = `${s.now.x.toFixed(2)}px ${s.now.y.toFixed(2)}px`;
      el.style.scale = `${s.now.sx.toFixed(4)} ${s.now.sy.toFixed(4)}`;
      moving = true;
    }
    if (moving || (!off && live.size)) raf = requestAnimationFrame(step);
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
  return () => {
    document.removeEventListener('pointermove', move);
    document.documentElement.removeEventListener('pointerleave', leave);
    cancelAnimationFrame(raf);
    for (const el of live.keys()) {
      el.style.translate = '';
      el.style.scale = '';
    }
    live.clear();
  };
}
