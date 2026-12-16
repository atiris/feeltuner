<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import type { Entry } from '../domain/entry';
  import { conceptColor, model } from '../domain/model';
  import { oklchToOklab } from '../gfx/color';
  import { WATER } from '../gfx/field';
  import { dock } from './dock-state.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { activeId } from './session.svelte';
  import { currentStage, field } from './stage.svelte';

  /**
   * Home is a small playground: today's entries float as pools in their feelings' colors
   * (a few drops of clear water on an empty day). They can be dragged, flicked and
   * merged, and a tap on empty water splashes. Nothing here changes any entry.
   */

  const TAP_PX = 8;
  /** How far a flick carries a pool: seconds of its release speed. */
  const FLICK_S = 0.22;
  const MAX_POOLS = 12;

  const concepts = new Map(model.concepts.map((c) => [c.id, c]));
  let pond: HTMLElement | undefined = $state();
  let today = $state<string[]>([]);
  const ids: number[] = [];

  let grabbed: { id: number; x: number; y: number; at: number; vx: number; vy: number } | null = null;
  let tap: { x: number; y: number } | null = null;

  const lead = (e: Entry): string =>
    e.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a)).conceptId;

  const bounds = (): DOMRect => pond!.getBoundingClientRect();

  /** Spots spread over the pond in a loose ring, so pools rarely start on top of each other. */
  function spot(i: number, n: number, r: DOMRect): { x: number; y: number } {
    if (n === 1) return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    const ang = -Math.PI / 2 + (i * Math.PI * 2) / n + (i % 2) * 0.3;
    const reach = Math.min(r.width, r.height) * (i % 2 ? 0.3 : 0.36);
    return { x: r.left + r.width / 2 + Math.cos(ang) * reach, y: r.top + r.height / 2 + Math.sin(ang) * reach };
  }

  function fill(entries: Entry[]): void {
    if (!pond) return;
    const r = bounds();
    const pools = entries.length
      ? entries.slice(0, MAX_POOLS).map((e) => {
          const c = concepts.get(lead(e));
          const o = c ? conceptColor(model, c) : null;
          const strength = Math.max(...e.feelings.map((f) => f.intensity));
          return { lab: o ? oklchToOklab(o.l, o.c, o.h) : WATER, r: 18 + strength * 4 };
        })
      : [22, 16, 19].map((size) => ({ lab: WATER, r: size }));
    pools.forEach((p, i) => {
      const at = spot(i, pools.length, r);
      const id = field.add(at.x, at.y, p.r, [...p.lab]);
      if (id !== null) ids.push(id);
    });
    currentStage()?.touchField();
  }

  /** Keeps a point inside the pond, a radius from its rim. */
  function clampTo(x: number, y: number, rad: number): { x: number; y: number } {
    const r = bounds();
    return {
      x: Math.min(Math.max(x, r.left + rad), r.right - rad),
      y: Math.min(Math.max(y, r.top + rad), r.bottom - rad),
    };
  }

  const ignore = (e: Event): boolean =>
    e.target instanceof Element &&
    !!e.target.closest('a, button, input, textarea, select, summary, .sheet, .dock, [aria-modal="true"]');

  function onDown(e: PointerEvent): void {
    if (e.button !== 0 || ignore(e) || dock.open) return;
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
    } else if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < TAP_PX && !ignore(e)) {
      currentStage()?.spill(e.clientX, e.clientY);
    }
    tap = null;
  }

  onMount(() => {
    let alive = true;
    const day = new Date();
    day.setHours(0, 0, 0, 0);
    void getDb()
      .then((db) => listEntries(db, activeId(), { from: day.getTime() }))
      .catch(() => [] as Entry[])
      .then((entries) => {
        if (!alive) return;
        today = entries.map((e) => t(`concept.${lead(e)}.label` as MessageKey));
        fill(entries);
      });
    addEventListener('pointerdown', onDown);
    addEventListener('pointermove', onMove);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    return () => {
      alive = false;
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      for (const id of ids) field.remove(id);
      currentStage()?.touchField();
    };
  });
</script>

<p class="prompt">{t(dock.kids ? 'home.prompt.kid' : 'home.prompt')}</p>
{#if today.length}<p class="sr-only">{t('home.today')} {today.join(', ')}</p>{/if}
<div class="pond" bind:this={pond} data-testid="home-pond" aria-hidden="true"></div>

<style>
  .prompt {
    margin: 0;
    font-size: var(--fs-1);
    color: var(--text);
  }
  .pond {
    flex: 1;
    min-height: 16rem;
    margin-top: 0.5rem;
    /* The pools are drawn on the canvas below; the pond only claims the touches. */
    touch-action: none;
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
</style>
