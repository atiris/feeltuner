<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import { districtFamily, districtHistory, dominant } from '../domain/districts';
  import type { Entry } from '../domain/entry';
  import { cityLights, rewards } from '../domain/rewards';
  import { familyLab, type Lab } from '../gfx/color';
  import { WATER } from '../gfx/field';
  import CityLights from './CityLights.svelte';
  import { dock } from './dock-state.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { activeId } from './session.svelte';
  import { currentStage, field } from './stage.svelte';
  import { tilt } from './tilt.svelte';

  /**
   * My city on home: the district I am in now as one pool of its family's color behind
   * Misty, with the lit windows of the days that led there, its name and what it means.
   * A tap opens the city tab of the journal. Without history the pool is clear, quiet water.
   */

  const msg = (key: string): string => t(key as MessageKey);

  /** Raw: only replaced, and a deep proxy makes the history pass slow. */
  let entries = $state.raw<Entry[] | null>(null);
  /** Px: a wide screen keeps the district a pool, not a lake. */
  const MAX_R = 150;

  let box: HTMLElement | undefined = $state();
  let label: HTMLElement | undefined = $state();
  let pool = $state<{ x: number; y: number; r: number } | null>(null);

  const now = Date.now();
  const here = $derived.by(() => {
    const day = entries ? districtHistory(entries, now).days.at(-1) : undefined;
    return day ? dominant(day.weights) : null;
  });
  const lights = $derived(entries && here ? cityLights(rewards(entries).days, now).filter((l) => l.district === here) : []);
  const kid = dock.kids;

  onMount(() => {
    let alive = true;
    void getDb()
      .then((db) => listEntries(db, activeId()))
      .catch(() => [] as Entry[])
      .then((list) => {
        if (alive) entries = list;
      });
    return () => {
      alive = false;
    };
  });

  /** Px the city moves against the tilt: a parallax of a glance. */
  const PARALLAX = 6;
  const shiftX = $derived(-tilt.x * PARALLAX);
  const shiftY = $derived(-tilt.y * PARALLAX);
  /** The pool as laid out without the parallax, for the lights and the retargets. */
  let live: { id: number; at: { x: number; y: number; r: number } } | null = null;

  /** The pool fills the scene below the text, centred, as large as that room allows. */
  function measure(): { x: number; y: number; r: number } {
    const b = box!.getBoundingClientRect();
    const top = (label ? label.getBoundingClientRect().bottom - shiftY : b.top) + 12;
    const r = Math.max(36, Math.min(b.width * 0.34, (b.bottom - top) * 0.45, MAX_R));
    return { x: b.left + b.width / 2, y: (top + b.bottom) / 2, r };
  }

  $effect(() => {
    if (!box || !entries) return;
    const lab: Lab = here ? familyLab(districtFamily(here)) : [...WATER];
    const faint = !here;
    // The tilt only retargets the pool (the effect below): re-adding it would also
    // drop the veil a composer opened over home.
    const id = untrack(() => {
      const at = measure();
      const added = field.add(at.x, at.y, at.r, lab, faint);
      if (added === null) return null;
      live = { id: added, at };
      field.setTarget(added, at.x + shiftX, at.y + shiftY);
      pool = at;
      return added;
    });
    if (id === null) return;
    currentStage()?.touchField();
    const relayout = (): void => {
      const next = measure();
      const ball = field.get(id);
      if (!ball) return;
      ball.r = next.r;
      live = { id, at: next };
      field.setTarget(id, next.x + shiftX, next.y + shiftY);
      pool = next;
      currentStage()?.touchField();
    };
    const resize = new ResizeObserver(relayout);
    resize.observe(box);
    addEventListener('resize', relayout);
    addEventListener('scroll', relayout);
    return () => {
      resize.disconnect();
      removeEventListener('resize', relayout);
      removeEventListener('scroll', relayout);
      field.remove(id);
      live = null;
      pool = null;
      currentStage()?.touchField();
    };
  });

  $effect(() => {
    const x = shiftX;
    const y = shiftY;
    untrack(() => {
      if (!live || !field.get(live.id)) return;
      field.setTarget(live.id, live.at.x + x, live.at.y + y);
      currentStage()?.touchField();
    });
  });
</script>

<a class="scene" href="#/journal/city" aria-label={t('home.city.open')} bind:this={box} data-testid="home-city">
  <span class="label" bind:this={label} style:translate="{shiftX}px {shiftY}px">
    {#if entries}
      <span class="title">{t('home.city.title')}</span>
      {#if here}
        <strong class="name" data-testid="home-city-here">{msg(`district.${here}.${kid ? 'kidName' : 'name'}`)}</strong>
        <span class="line">{msg(`district.${here}.${kid ? 'kidLine' : 'line'}`)}</span>
      {:else}
        <span class="line">{t('home.city.empty')}</span>
      {/if}
    {/if}
  </span>
</a>
{#if pool}
  <div class="lights" aria-hidden="true" style:translate="{shiftX}px {shiftY}px"><CityLights {lights} poolOf={() => pool ?? undefined} /></div>
{/if}

<style>
  .scene {
    flex: 1;
    min-height: 14rem;
    padding-top: 0.6rem;
    color: var(--text);
    text-align: center;
    text-decoration: none;
    text-shadow: 0 1px 6px rgb(0 0 0 / 0.7);
  }
  .scene:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 4px;
    border-radius: 1rem;
  }
  .label {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
  }
  .title {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .name {
    font-size: var(--fs-1);
    font-weight: 650;
  }
  .line {
    max-width: 22rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .lights {
    position: fixed;
    inset: 0;
    z-index: 2;
    pointer-events: none;
  }
</style>
