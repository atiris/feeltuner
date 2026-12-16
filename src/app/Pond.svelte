<script lang="ts" module>
  import { WATER } from '../gfx/field';
  import type { Lab } from '../gfx/color';

  export interface PondPool {
    lab: Lab;
    r: number;
    /** Clear background water: drawn faint and drifting (a flag, as callers proxy the list). */
    faint?: boolean;
  }

  /** The empty-day pond: a few drops of clear water that slowly drift. */
  export const CLEAR_DROPS: PondPool[] = [22, 16, 19, 14, 18].map((r) => ({ lab: WATER, r, faint: true }));
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { dock } from './dock-state.svelte';
  import { currentStage, field } from './stage.svelte';
  import { sizeJitter } from '../gfx/variation';

  /**
   * A pond of liquid pools on the shared field, drawn on the canvas below: they can be
   * dragged, flicked and merged, and a tap on empty water spills. Only touches that land
   * on the pond's own box count, so cards and controls above it keep theirs.
   */
  interface Props {
    /** Null while the caller is still loading: the pond keeps its room, empty. */
    pools: PondPool[] | null;
    testid?: string;
  }
  let { pools, testid }: Props = $props();

  const TAP_PX = 8;
  /** How far a flick carries a pool: seconds of its release speed. */
  const FLICK_S = 0.22;

  let pond: HTMLElement | undefined = $state();
  let ids: number[] = [];

  let grabbed: { id: number; x: number; y: number; at: number; vx: number; vy: number } | null = null;
  let tap: { x: number; y: number } | null = null;

  const bounds = (): DOMRect => pond!.getBoundingClientRect();

  /** Spots spread over the pond in a loose ring, so pools rarely start on top of each other. */
  function spot(i: number, n: number, r: DOMRect): { x: number; y: number } {
    if (n === 1) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / n + (i % 2) * 0.3;
    const reach = Math.min(r.width, r.height) * (i % 2 ? 0.3 : 0.36);
    return { x: r.left + r.width / 2 + Math.cos(ang) * reach, y: r.top + r.height / 2 + Math.sin(ang) * reach };
  }

  function drain(): void {
    for (const id of ids) field.remove(id);
    ids = [];
  }

  $effect(() => {
    if (!pond || !pools) return;
    const r = bounds();
    pools.forEach((p, i) => {
      const at = spot(i, pools.length, r);
      // Each pool a touch larger or smaller than its strength alone would make it.
      const id = field.add(at.x, at.y, p.r * sizeJitter(i + 1, 0.1), [...p.lab], p.faint);
      if (id !== null) ids.push(id);
    });
    currentStage()?.touchField();
    return () => {
      drain();
      currentStage()?.touchField();
    };
  });

  /**
   * Clear water never quite rests: each drop on its own random timer runs a little way
   * down, mostly straight with a slight sideways wander, never up and never all together.
   * One that reached the bottom condenses again near the top.
   */
  $effect(() => {
    if (!pools?.every((p) => p.faint) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const timers = new Map<number, number>();
    const drift = (id: number): void => {
      timers.set(
        id,
        window.setTimeout(
          () => {
            const b = field.get(id);
            if (!b || !pond) return;
            if (grabbed?.id !== id) {
              const r = bounds();
              if (b.y + b.r >= r.bottom - 2) {
                const x = r.left + b.r + Math.random() * (r.width - 2 * b.r);
                Object.assign(b, { x, y: r.top + b.r, tx: x, ty: r.top + b.r, vx: 0, vy: 0 });
              } else {
                const fall = 20 + Math.random() * 50;
                const to = clampTo(b.x + (Math.random() - 0.5) * fall * 0.4, b.y + fall, b.r);
                field.setTarget(id, to.x, to.y);
              }
              currentStage()?.touchField();
            }
            drift(id);
          },
          3000 + Math.random() * 9000,
        ),
      );
    };
    for (const id of ids) drift(id);
    return () => timers.forEach((t) => clearTimeout(t));
  });

  /** Keeps a point inside the pond, a radius from its rim. */
  function clampTo(x: number, y: number, rad: number): { x: number; y: number } {
    const r = bounds();
    return {
      x: Math.min(Math.max(x, r.left + rad), r.right - rad),
      y: Math.min(Math.max(y, r.top + rad), r.bottom - rad),
    };
  }

  const mine = (e: Event): boolean => e.target === pond;

  function onDown(e: PointerEvent): void {
    if (e.button !== 0 || !mine(e) || dock.open) return;
    const pool = field.hit(e.clientX, e.clientY);
    if (pool && ids.includes(pool.id)) {
      grabbed = { id: pool.id, x: e.clientX, y: e.clientY, at: performance.now(), vx: 0, vy: 0 };
      field.grab(pool.id, e.clientX, e.clientY);
      currentStage()?.touchField();
    } else {
      tap = { x: e.clientX, y: e.clientY };
    }
  }

  function onMove(e: PointerEvent): void {
    if (!grabbed) return;
    const now = performance.now();
    const dt = Math.max((now - grabbed.at) / 1000, 1e-3);
    // A short smoothing of the finger's speed, for the flick on release.
    const k = Math.min(dt / 0.05, 1);
    grabbed.vx += ((e.clientX - grabbed.x) / dt - grabbed.vx) * k;
    grabbed.vy += ((e.clientY - grabbed.y) / dt - grabbed.vy) * k;
    grabbed.x = e.clientX;
    grabbed.y = e.clientY;
    grabbed.at = now;
    field.drag(grabbed.id, e.clientX, e.clientY);
    currentStage()?.touchField();
  }

  function onUp(e: PointerEvent): void {
    if (grabbed) {
      const { id, vx, vy, at } = grabbed;
      grabbed = null;
      const joined = field.release(id);
      const b = field.get(id);
      // Held still before letting go, it rests where it is; else it is flicked on.
      if (b && joined === null && performance.now() - at < 80) {
        b.vx = vx;
        b.vy = vy;
        const to = clampTo(b.x + vx * FLICK_S, b.y + vy * FLICK_S, b.r);
        field.setTarget(id, to.x, to.y);
      }
      currentStage()?.touchField();
    } else if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < TAP_PX && mine(e)) {
      // The tap leaves a drop that dries slowly and can be played with like the pools.
      const id = currentStage()?.spill(e.clientX, e.clientY, true) ?? null;
      ids = ids.filter((i) => field.get(i));
      if (id !== null) ids.push(id);
    }
    tap = null;
  }

  onMount(() => {
    addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    return () => {
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
    };
  });
</script>

<div class="pond" bind:this={pond} data-testid={testid} aria-hidden="true"></div>

<style>
  .pond {
    flex: 1;
    min-height: 16rem;
    /* The pools are drawn on the canvas below; the pond only claims the touches. */
    touch-action: none;
  }
</style>
