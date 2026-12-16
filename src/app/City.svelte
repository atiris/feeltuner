<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { activeId, isGuest } from './session.svelte';
  import { switcher } from './profile-state.svelte';
  import { dock } from './dock-state.svelte';
  import { listEntries, listEvents } from '../data/entries';
  import {
    districtFamily,
    districtHistory,
    dominant,
    dropPosition,
    nextDistricts,
    type DistrictHistory,
  } from '../domain/districts';
  import type { Entry, KeyEvent } from '../domain/entry';
  import { districtOf, model } from '../domain/model';
  import { cityLights, rewards, timeHere } from '../domain/rewards';
  import { familyLab } from '../gfx/color';
  import { conceptLabel } from './concept-label';
  import DropDot from './DropDot.svelte';
  import HelpLink from './HelpLink.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import Sheet from './Sheet.svelte';
  import WhatNow from './WhatNow.svelte';
  import { currentStage, field } from './stage.svelte';
  import Stats from './Stats.svelte';
  import { routeHref } from './routes';

  /** Entries needed before the patterns panel has something to say. */
  const SPARSE = 5;
  const PLAY_MS = 150;
  const msg = (key: string): string => t(key as MessageKey);

  interface Spot {
    id: string;
    x: number;
    y: number;
    r: number;
  }

  /** Raw: the lists are only replaced, and a deep proxy makes every pass over a long history slow. */
  let entries = $state.raw<Entry[]>([]);
  let events = $state.raw<KeyEvent[]>([]);
  let loaded = $state(false);
  let failed = $state(false);
  let tab = $state<'map' | 'stats'>('map');
  let frame = $state(0);
  let playing = $state(false);
  let open = $state<string | null>(null);
  let whatNow = $state<string | null>(null);
  let spots = $state<Spot[]>([]);
  let fieldEl: HTMLElement | undefined = $state();

  const now = Date.now();
  const history = $derived<DistrictHistory>(districtHistory(entries, now));
  const days = $derived(history.days);
  const last = $derived(Math.max(0, days.length - 1));
  const at = $derived(days[Math.min(frame, last)]);
  const here = $derived(at ? dominant(at.weights) : null);
  const peak = $derived(at ? Math.max(...at.weights.values()) : 0);
  const lastMove = $derived([...history.moves].reverse().find((mv) => at && mv.at <= at.day));
  const sparse = $derived(entries.length < SPARSE);
  /** Strongest feeling of the newest entry up to the frame; it tints the "me" drop. */
  const lead = $derived.by(() => {
    const e = entries.find((x) => !at || x.time < at.day + 86_400_000);
    return e ? e.feelings.reduce((a, b) => (b.intensity > a.intensity ? b : a)).conceptId : null;
  });

  /** One light per logged day up to the scrubber, in the district that led it. */
  const rewardDays = $derived(rewards(entries).days);
  const lights = $derived(cityLights(rewardDays, at ? at.day + 86_400_000 - 1 : now));
  const placedLights = $derived(
    lights.flatMap((l) => {
      const s = spotOf(l.district);
      return s ? [{ ...l, x: s.x + l.dx * s.r * 0.8, y: s.y + l.dy * s.r * 0.8 }] : [];
    }),
  );
  const mine = $derived(open ? timeHere(entries, open, now) : null);
  const nameOf = (id: string): string => msg(`district.${id}.${dock.kids ? 'kidName' : 'name'}`);
  /** A child's story of the week: the districts its feelings of the last 7 days walked through, oldest first. */
  const story = $derived.by(() => {
    const from = now - 7 * 86_400_000;
    const ids: string[] = [];
    for (const e of [...entries].reverse()) {
      if (e.time < from || e.deletedAt !== undefined) continue;
      for (const f of e.feelings) {
        const c = model.concepts.find((x) => x.id === f.conceptId);
        const d = c && districtOf(model, c);
        if (d && !ids.includes(d.id)) ids.push(d.id);
      }
    }
    return ids;
  });
  const dateLabel = (time: number): string =>
    new Date(time).toLocaleDateString(currentLang(), { day: 'numeric', month: 'short', year: 'numeric' });

  async function load(): Promise<void> {
    try {
      const db = await getDb();
      [entries, events] = await Promise.all([listEntries(db, activeId()), listEvents(db, activeId())]);
    } catch {
      failed = true;
    }
    frame = Math.max(0, history.days.length - 1);
    loaded = true;
  }

  onMount(() => void load());

  // Playback walks the scrubber one day at a time and stops at today.
  $effect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      if (frame >= last) playing = false;
      else frame += 1;
    }, PLAY_MS);
    return () => clearInterval(timer);
  });

  function togglePlay(): void {
    if (!playing && frame >= last) frame = 0;
    playing = !playing;
  }

  /** District pools are the field's balls: they rest on the stylized map and breathe with the weights. */
  const balls = new Map<string, number>();
  /** Radius velocity per district, px per frame. */
  const swell = new Map<string, number>();
  let holdTimer = 0;
  /** A press-and-hold on the "me" drop opens the profile switcher. */
  const holdStart = (e: PointerEvent): void => {
    if (isGuest() || !dropAt || Math.hypot(e.clientX - dropAt.x, e.clientY - dropAt.y) > 24) return;
    holdTimer = window.setTimeout(() => (switcher.open = true), 600);
  };
  const holdEnd = (): void => clearTimeout(holdTimer);
  let raf = 0;

  const bounds = () => {
    const r = fieldEl?.getBoundingClientRect();
    return r ?? new DOMRect(0, 120, innerWidth, 300);
  };
  /** The districts' map positions do not span 0..1 symmetrically; this shift centres the cluster in the field. */
  const centring = (axis: 'x' | 'y'): number => {
    const v = model.districts.map((d) => d.position[axis]);
    return 0.5 - (Math.min(...v) + Math.max(...v)) / 2;
  };
  const shift = { x: centring('x'), y: centring('y') };
  const halfX = (() => {
    const v = model.districts.map((d) => d.position.x);
    return (Math.max(...v) - Math.min(...v)) / 2;
  })();
  /** The cluster is drawn up to this much larger than the field's own unit, spilling past it. */
  const CLUSTER = 1.3;
  /** Px the widest pool may reach past the field's side (into the page padding). */
  const BLEED = 12;
  const unitRadius = (b: DOMRect): number => Math.max(34, Math.min(b.width * 0.2, b.height * 0.21));
  /** Unscaled px per unit of map position, the same on both axes so a wide screen keeps one cluster. */
  const unitSpan = (b: DOMRect): number => {
    const r = unitRadius(b);
    return Math.min(b.width - 2 * r, b.height - 2 * r);
  };
  /** CLUSTER, or less where the widest district at its largest (1.15 x base) would leave the screen. */
  const scale = (b: DOMRect): number =>
    Math.min(CLUSTER, (b.width / 2 + BLEED) / (halfX * unitSpan(b) + 1.15 * unitRadius(b)));
  const baseRadius = (b: DOMRect): number => unitRadius(b) * scale(b);
  /** Px per unit of map position. */
  const span = (b: DOMRect): { w: number; h: number } => {
    const s = unitSpan(b) * scale(b);
    return { w: s, h: s };
  };
  const place = (b: DOMRect, x: number, y: number) => {
    const s = span(b);
    return { x: b.left + b.width / 2 + (x + shift.x - 0.5) * s.w, y: b.top + b.height / 2 + (y + shift.y - 0.5) * s.h };
  };
  const targetRadius = (id: string, base: number): number =>
    base * (0.7 + 0.45 * (peak ? (at?.weights.get(id) ?? 0) / peak : 0));

  function layout(): void {
    const b = bounds();
    const base = baseRadius(b);
    for (const d of model.districts) {
      const p = place(b, d.position.x, d.position.y);
      let id = balls.get(d.id);
      if (id === undefined || !field.get(id)) {
        const added = field.add(p.x, p.y, base * 0.7, familyLab(districtFamily(d.id)));
        if (added === null) continue;
        id = added;
        balls.set(d.id, id);
      }
      field.setTarget(id, p.x, p.y);
    }
    currentStage()?.touchField();
  }

  function tick(): void {
    const b = bounds();
    const base = baseRadius(b);
    const next: Spot[] = [];
    for (const d of model.districts) {
      const ball = field.get(balls.get(d.id) ?? -1);
      if (!ball) continue;
      const goal = targetRadius(d.id, base);
      // A per-frame spring on the radius: it grows with the weights and wobbles after a tap.
      const v = ((swell.get(d.id) ?? 0) + (goal - ball.r) * 0.12) * 0.78;
      if (Math.abs(ball.r - goal) > 0.2 || Math.abs(v) > 0.05) {
        ball.r += v;
        swell.set(d.id, v);
        currentStage()?.touchField();
      } else swell.delete(d.id);
      next.push({ id: d.id, x: ball.x, y: ball.y, r: ball.r });
    }
    const moved = next.length !== spots.length || next.some((s, i) => Math.hypot(s.x - spots[i]!.x, s.y - spots[i]!.y) > 0.4 || Math.abs(s.r - spots[i]!.r) > 0.2);
    if (moved) spots = next;
    raf = requestAnimationFrame(tick);
  }

  $effect(() => {
    if (tab !== 'map' || !loaded || failed) return;
    layout();
    raf = requestAnimationFrame(tick);
    const relayout = () => layout();
    const resize = new ResizeObserver(relayout);
    if (fieldEl) resize.observe(fieldEl);
    addEventListener('resize', relayout);
    addEventListener('scroll', relayout);
    return () => {
      cancelAnimationFrame(raf);
      resize.disconnect();
      removeEventListener('resize', relayout);
      removeEventListener('scroll', relayout);
      field.clear();
      balls.clear();
      swell.clear();
      spots = [];
      currentStage()?.touchField();
    };
  });

  /** A tapped district ripples and swells for a moment (`tick` eases it back), then opens. */
  function tapDistrict(s: Spot): void {
    const ball = field.get(balls.get(s.id) ?? -1);
    if (ball) ball.r *= 1.18;
    currentStage()?.spill(s.x, s.y);
    open = s.id;
  }

  const spotOf = (id: string): Spot | undefined => spots.find((s) => s.id === id);
  const dropAt = $derived.by(() => {
    if (!at || !here) return null;
    const home = spotOf(here);
    const pos = dropPosition(at.weights);
    const dm = model.districts.find((d) => d.id === here);
    if (!home || !pos || !dm) return null;
    const s = span(bounds());
    return { x: home.x + (pos.x - dm.position.x) * s.w, y: home.y + (pos.y - dm.position.y) * s.h };
  });
  const paths = $derived(
    here && dropAt
      ? nextDistricts(here).flatMap((id) => {
          const s = spotOf(id);
          return s ? [{ id, x: s.x, y: s.y }] : [];
        })
      : [],
  );

  const eventDays = $derived(
    events.flatMap((ev) => {
      const i = days.findIndex((d) => ev.time >= d.day && ev.time < d.day + 86_400_000);
      return i >= 0 ? [{ ev, i }] : [];
    }),
  );
</script>

<svelte:window onpointerdown={holdStart} onpointerup={holdEnd} onpointercancel={holdEnd} />

<div class="city">
  <div class="tabs">
    {#if !dock.kids}
      <div class="tablist" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'map'} onclick={() => (tab = 'map')}>{t('city.tab.map')}</button>
        <button type="button" role="tab" aria-selected={tab === 'stats'} onclick={() => (tab = 'stats')}>{t('city.tab.stats')}</button>
      </div>
    {/if}
    <HelpLink topic="city" />
  </div>

  {#if failed}
    <p class="note" role="alert">{t('city.error')}</p>
  {:else if tab === 'stats'}
    <Stats {entries} sparse={sparse} />
  {:else}
    <div class="head" aria-live="polite">
      {#if !loaded}
        <span></span>
      {:else if here}
        <span class="now">{t('city.now')} <strong data-testid="city-here">{nameOf(here)}</strong></span>
        {#if lastMove}
          <span class="note">{t('city.moved')} {nameOf(lastMove.from)} → {nameOf(lastMove.to)} · {dateLabel(lastMove.at)}</span>
        {/if}
      {:else}
        <span class="note">{t(dock.kids ? 'city.kid.empty' : 'city.empty')}</span>
        <a class="chip cta" href={routeHref('log')}>{t('city.empty.cta')}</a>
      {/if}
    </div>

    {#if dock.kids && story.length}
      <p class="story" data-testid="city-story">{t('city.kid.story').replace('{list}', story.map(nameOf).join(' → '))}</p>
    {/if}

    <div class="field" bind:this={fieldEl} data-testid="city-field"></div>

    <svg class="paths" aria-hidden="true">
      {#each paths as p (p.id)}
        <line x1={dropAt!.x} y1={dropAt!.y} x2={p.x} y2={p.y} />
      {/each}
    </svg>

    <div class="spots">
      {#each spots as s (s.id)}
        <button
          type="button"
          class="spot"
          class:here={s.id === here}
          data-district={s.id}
          style:left="{s.x}px"
          style:top="{s.y}px"
          style:width="{s.r * 1.6}px"
          style:height="{s.r * 1.6}px"
          onclick={() => tapDistrict(s)}
        >
          <span>{nameOf(s.id)}</span>
        </button>
      {/each}
      {#each placedLights as l (l.key)}
        <i class="light" data-testid="city-light" style:left="{l.x}px" style:top="{l.y}px" style:--glow={l.glow}></i>
      {/each}
      {#if dropAt}
        <span class="me" data-testid="city-me" style:left="{dropAt.x}px" style:top="{dropAt.y}px">
          <DropDot concepts={lead ? [lead] : []} size={34} />
        </span>
      {/if}
    </div>

    {#if loaded && !failed}
      {#if days.length > 1}
        <div class="scrub">
          <button type="button" class="chip" onclick={togglePlay}>{playing ? t('city.pause') : t('city.play')}</button>
          <div class="track">
            <input
              type="range"
              min="0"
              max={last}
              step="1"
              aria-label={t('city.scrub')}
              aria-valuetext={at ? dateLabel(at.day) : ''}
              value={frame}
              oninput={(e) => {
                playing = false;
                frame = Number(e.currentTarget.value);
              }}
            />
            {#each eventDays as m (m.ev.id)}
              <span class="mark" title={m.ev.title} style:--at={m.i / last}></span>
            {/each}
          </div>
          <span class="when">{at ? dateLabel(at.day) : ''}</span>
        </div>
      {/if}
      {#if entries.length && sparse && !dock.kids}
        <p class="note">{t('city.sparse')}</p>
      {/if}
    {/if}
  {/if}
</div>

{#if whatNow}
  <WhatNow district={whatNow} onclose={() => (whatNow = null)} />
{:else if open}
  <Sheet label={nameOf(open)} onclose={() => (open = null)}>
    <h3>{nameOf(open)}</h3>
    <p>{msg(`district.${open}.${dock.kids ? 'kidDescription' : 'description'}`)}</p>
    {#if mine}
      <h4>{t('city.here')}</h4>
      {#if mine.days}
        <p data-testid="time-here">
          {t('city.here.days').replace('{n}', String(mine.days))} · {t('city.here.last').replace('{date}', dateLabel(mine.last!))}
        </p>
        {#if mine.feelings.length}
          <p class="note">{t('city.here.led').replace('{list}', [...mine.feelings.map((id) => conceptLabel(id)), ...mine.areas.map((a) => msg(`area.${a}`))].join(', '))}</p>
        {/if}
      {:else}
        <p class="note">{t('city.here.none')}</p>
      {/if}
    {/if}
    <h4>{t('city.next')}</h4>
    <div class="actions">
      {#each nextDistricts(open) as id (id)}
        <button type="button" class="btn soft" onclick={() => (open = id)}>{nameOf(id)}</button>
      {/each}
    </div>
    <div class="actions">
      <button type="button" class="btn" onclick={() => (whatNow = open)}>{t('whatnow.open')}</button>
      <button type="button" class="btn soft" onclick={() => (open = null)}>{t('city.close')}</button>
    </div>
  </Sheet>
{/if}

<style>
  .city {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    margin-top: 0.4rem;
  }
  .story {
    margin: 0;
    font-size: var(--fs-1);
    line-height: 1.4;
  }
  .tabs,
  .tablist {
    display: flex;
    gap: 0.4rem;
  }
  .tabs button,
  .chip {
    font: inherit;
    color: var(--text);
    min-height: 2.75rem;
    padding: 0 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.25);
    background: rgb(255 255 255 / 0.08);
    cursor: pointer;
  }
  .tabs button[aria-selected='true'] {
    border-color: var(--text);
    background: rgb(255 255 255 / 0.25);
    font-weight: 600;
  }
  .light {
    position: absolute;
    width: 6px;
    height: 6px;
    margin: -3px 0 0 -3px;
    border-radius: 50%;
    background: oklch(0.96 0.08 95);
    opacity: calc(0.35 + 0.65 * var(--glow));
    box-shadow: 0 0 calc(4px + 6px * var(--glow)) oklch(0.9 0.12 95 / 0.8);
    pointer-events: none;
  }
  .head {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
    min-height: 2.8rem;
  }
  .cta {
    display: inline-flex;
    align-items: center;
    text-decoration: none;
  }
  .now {
    font-size: var(--fs-1);
  }
  .note {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .field {
    height: calc(100dvh - 28rem);
    min-height: 14rem;
  }
  .paths,
  .spots {
    position: fixed;
    inset: 0;
    z-index: 2;
    pointer-events: none;
  }
  .paths {
    width: 100%;
    height: 100%;
  }
  .paths line {
    stroke: rgb(255 255 255 / 0.4);
    stroke-width: 2;
    stroke-dasharray: 2 8;
    stroke-linecap: round;
  }
  .spot {
    position: absolute;
    transform: translate(-50%, -50%);
    display: grid;
    place-items: center;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--text);
    font: inherit;
    font-size: var(--fs-0);
    line-height: 1.15;
    text-align: center;
    text-shadow: 0 1px 6px rgb(0 0 0 / 0.7);
    pointer-events: auto;
    cursor: pointer;
  }
  .spot span {
    max-width: 6.5rem;
    margin-top: 2.4rem;
  }
  .spot.here span {
    font-weight: 650;
  }
  .spot:focus-visible {
    outline: 2px solid var(--text);
  }
  .me {
    position: absolute;
    z-index: 3;
    transform: translate(-50%, -50%);
    transition:
      left var(--dur-slow) var(--ease-out),
      top var(--dur-slow) var(--ease-out);
  }
  @media (prefers-reduced-motion: reduce) {
    .me {
      transition: none;
    }
  }
  .scrub {
    max-width: 44rem;
    display: flex;
    align-items: center;
    gap: 0.6rem;
  }
  .track {
    --thumb: 1.4rem;
    position: relative;
    flex: 1;
    display: grid;
  }
  .track input {
    width: 100%;
    margin: 0;
    accent-color: var(--c-calm);
  }
  .mark {
    position: absolute;
    top: -0.2rem;
    left: calc(var(--thumb) / 2 + var(--at) * (100% - var(--thumb)));
    width: 0.5rem;
    height: 0.5rem;
    transform: translateX(-50%) rotate(45deg);
    background: var(--c-approach);
    pointer-events: none;
  }
  .when {
    min-width: 6.5rem;
    text-align: right;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  h4 {
    margin: 0.2rem 0 0;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
</style>
