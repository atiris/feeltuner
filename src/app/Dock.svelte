<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { t } from './i18n.svelte';
  import { currentRoute, openRoute } from './router.svelte';
  import { helpHref } from './routes';
  import { oklabToSrgb } from '../gfx/color';
  import { conceptLab, currentStage, foreground, gfx } from './stage.svelte';
  import { dock, readSafeInsets } from './dock-state.svelte';
  import { activeId } from './session.svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import type { Entry } from '../domain/entry';
  import { BEAD, beadPoints, clampToScreen, dockPoint, eyeOffset, mouthPath, rubberBand, type Insets } from './dock-math';
  import { stepSpring, type SpringState } from '../gfx/spring';
  import { composer, composerGeometry, composing, finder, openComposer, pourMarked, toggleFinder } from './composer-state.svelte';
  import { pourable } from '../domain/composer';
  import { chooserOf, conceptAt, conceptOfFocus, hint, type HintTarget } from './concept-hint.svelte';
  import ConceptCard from './ConceptCard.svelte';
  import GlassBead from './GlassBead.svelte';
  import MenuDrop from './MenuDrop.svelte';
  import MenuDrawer from './MenuDrawer.svelte';
  import BoundaryNow from './BoundaryNow.svelte';
  import FinderSheet from './FinderSheet.svelte';
  import { boundaryUi } from './boundary-state.svelte';

  /** Glass beads in Misty's row on every route: the search and the filter, docked above it, and help. */
  const BEADS = [
    { id: 'search', key: 'composer.search.label', icon: 'M10.5 10.5m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5' },
    { id: 'filter', key: 'home.bead.filter', icon: 'M4 6h16M7 12h10M10 18h4' },
    { id: 'help', key: 'nav.help', icon: 'M9.2 9a2.9 2.9 0 1 1 3.9 2.7c-.7.3-1.1.9-1.1 1.6v.7M12 17.5v.01' },
  ] as const;

  /** Finger travel before a press becomes a drag. */
  const DRAG_SLOP = 8;

  /**
   * The screen Misty lives on: the layout width and the small viewport
   * height (100svh), which stays put while a phone's address bar slides away on scroll.
   */
  let probe: HTMLElement | undefined = $state();
  let vw = $state(document.documentElement.clientWidth);
  let vh = $state(innerHeight);
  let safe = $state<Insets>({ top: 0, right: 0, bottom: 0, left: 0 });
  /** Where the drop is drawn; the springs below move it. */
  let x = $state(0);
  let y = $state(0);
  let pointer = $state({ x: 0, y: 0 });
  let blink = $state(false);
  let dropButton: HTMLButtonElement | undefined = $state();
  let menuButton: HTMLElement | undefined = $state();

  const sx: SpringState = { x: 0, v: 0 };
  const sy: SpringState = { x: 0, v: 0 };
  let target = { x: 0, y: 0 };
  let dragging = false;
  let grab = { x: 0, y: 0 };
  let press: { x: number; y: number; moved: boolean } | null = null;
  /** The click that follows a drag must not open the composer. */
  let swallowClick = false;
  /** The feeling under the dragged drop. */
  let over: HintTarget | null = null;
  /** The card came from a drag: closing it hands the focus back to Misty. */
  let cardFromDrag = false;
  let raf = 0;
  let lastFrame = 0;

  const radius = $derived(gfx.params.radius);
  const hit = $derived(Math.max(radius * 2.2, 48));
  /** While the composer is open Misty springs up to the talk position. */
  const home = $derived(composing() ? composerGeometry().misty : dockPoint(vw, vh, radius, safe));
  const eyes = $derived(eyeOffset(pointer.x - x, pointer.y - y, radius * 0.1));
  const beads = $derived(beadPoints(dockPoint(vw, vh, radius, safe), radius, vw, safe));
  /** The footer band starts a little above the row. */
  const bandTop = $derived(dockPoint(vw, vh, radius, safe).y - radius - 36);
  const onHome = $derived(currentRoute() === '');

  function bead(id: (typeof BEADS)[number]['id']): void {
    closeMenu();
    if (id === 'help') return openRoute('help');
    // The finder lives on home: from another route the bead goes there with it open.
    if (!onHome) openRoute('');
    toggleFinder(id);
  }

  // The finder belongs to home.
  $effect(() => {
    if (!onHome) finder.mode = null;
  });

  /** Misty asks to be filled while a pourable drop is marked. */
  const fill = $derived(composing() && pourable(composer.marked));
  /** A full-screen composer panel covers the talk position: Misty steps out of its way. */
  const covered = $derived(composer.panel === 'body' || composer.panel === 'meaning');

  $effect(() => {
    composer.screen = { vw, vh, safe };
  });

  // Pick once per mount, independently of the journal and of pointer movement.
  const available = ['joy', 'sadness', 'anger', 'fear', 'disgust'];
  const pigments = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => {
    const [id] = available.splice(Math.floor(Math.random() * available.length), 1);
    return oklabToSrgb(conceptLab(id!));
  });

  const publish = (): void => {
    x = sx.x;
    y = sy.x;
    gfx.place = { visible: true, x, y, pigments: composer.open ? [] : pigments };
  };

  /** Spring follow: stiff while a finger holds the drop, loose and jelly once it is let go. */
  function frame(now: number): void {
    raf = 0;
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const k = dragging ? 520 : 120;
    const c = 2 * (dragging ? 0.85 : 0.5) * Math.sqrt(k);
    for (let i = 0; i < 4; i++) {
      stepSpring(sx, target.x, k, c, dt / 4);
      stepSpring(sy, target.y, k, c, dt / 4);
      // A fling stretches only a little past the edge: the band eats the outward speed.
      const band = rubberBand({ x: sx.x, y: sy.x }, vw, vh, radius);
      if (band.x !== sx.x) [sx.x, sx.v] = [band.x, (band.x - sx.x) * sx.v > 0 ? sx.v : 0];
      if (band.y !== sy.x) [sy.x, sy.v] = [band.y, (band.y - sy.x) * sy.v > 0 ? sy.v : 0];
    }
    publish();
    const settled = Math.hypot(sx.x - target.x, sy.x - target.y) < 0.2 && Math.hypot(sx.v, sy.v) < 2 && !dragging;
    if (settled) {
      sx.x = target.x;
      sy.x = target.y;
      sx.v = sy.v = 0;
      publish();
    } else {
      raf = requestAnimationFrame(frame);
    }
  }

  function follow(to: { x: number; y: number }): void {
    target = to;
    // Reduced motion and the still tier: Misty steps to his place without a spring.
    if (gfx.tier === 'static' && !dragging) {
      cancelAnimationFrame(raf);
      raf = 0;
      [sx.x, sy.x, sx.v, sy.v] = [to.x, to.y, 0, 0];
      publish();
      return;
    }
    if (!raf) {
      lastFrame = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  // Resizes send the drop home; the springs carry it there.
  $effect(() => {
    if (!dragging) follow(home);
  });

  // The drop wears the color of the latest entry.
  $effect(() => {
    if (dock.mood) gfx.params.tintHue = dock.mood.hue;
  });

  function down(e: PointerEvent): void {
    if (e.button !== 0) return;
    swallowClick = false;
    dropButton?.setPointerCapture(e.pointerId);
    grab = { x: e.clientX - sx.x, y: e.clientY - sy.x };
    currentStage()?.pressAt(sx.x, sy.x);
    press = { x: e.clientX, y: e.clientY, moved: false };
  }

  function move(e: PointerEvent): void {
    // While the composer is open Misty stays where it put him.
    if (!press || composer.open) return;
    if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_SLOP) {
      press.moved = true;
      dragging = true;
      closeMenu();
      // A drag is no press: Misty springs back round and only leans and wobbles as he moves.
      currentStage()?.release();
    }
    if (dragging) {
      follow(clampToScreen({ x: e.clientX - grab.x, y: e.clientY - grab.y }, vw, vh, radius));
      if (dropButton) hover(conceptAt(e.clientX, e.clientY, dropButton));
    }
  }

  /** The feeling under Misty glows softly while he is dragged over it. */
  function hover(next: HintTarget | null): void {
    if (over?.el !== next?.el) {
      over?.el?.removeAttribute('data-hint-over');
      next?.el?.setAttribute('data-hint-over', '');
    }
    over = next;
    hint.over = next?.id ?? null;
  }

  function up(): void {
    if (!press) return;
    const was = press;
    press = null;
    currentStage()?.release();
    if (was.moved) swallowClick = true;
    if (!dragging) return;
    dragging = false;
    const target = over;
    hover(null);
    // Dropped on a feeling he tells about it; either way he springs back home.
    if (target) openCard(target, true);
    follow(home);
  }

  /** A tap on Misty opens the composer; while it is open, it pours the marked feeling into him. */
  function click(): void {
    if (swallowClick) {
      swallowClick = false;
      return;
    }
    if (!composer.open) {
      closeMenu();
      openComposer();
    } else if (pourMarked()) navigator.vibrate?.(10);
  }

  function toggleMenu(): void {
    if (dock.open) closeMenu(true);
    else dock.open = true;
  }

  function closeMenu(refocus = false): void {
    if (!dock.open) return;
    dock.open = false;
    if (refocus) menuButton?.focus();
  }

  /** What now from the menu reads the latest entry's feelings; without one, its help page. */
  let whatNow = $state<Entry | null>(null);

  async function openWhatNow(): Promise<void> {
    const [latest] = await listEntries(await getDb(), activeId());
    if (latest) whatNow = latest;
    else location.hash = helpHref('what_now');
  }

  let card = $state<{ id: string; choose: (() => void) | null } | null>(null);

  function openCard(target: HintTarget, fromDrag: boolean): void {
    cardFromDrag = fromDrag;
    hint.tip = false;
    card = { id: target.id, choose: chooserOf(target) };
  }

  async function closeCard(): Promise<void> {
    card = null;
    if (!cardFromDrag) return;
    // After the sheet has handed the focus back to its opener.
    await tick();
    dropButton?.focus();
  }

  function chooseFromCard(): void {
    const choose = card?.choose;
    card = null;
    choose?.();
  }

  function windowKeys(e: KeyboardEvent): void {
    swallowClick = false;
    if (e.key === '?' && !card && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      const target = conceptOfFocus(document.activeElement);
      if (target) {
        e.preventDefault();
        openCard(target, false);
      }
    }
  }

  function track(e: PointerEvent): void {
    currentStage()?.pointerMove(e.clientX, e.clientY, e.pointerType === 'mouse');
    if (dock.kids) pointer = { x: e.clientX, y: e.clientY };
  }

  onMount(() => {
    const resize = (): void => {
      vw = probe!.clientWidth;
      vh = probe!.clientHeight;
      safe = readSafeInsets();
    };
    resize();
    const home0 = dockPoint(vw, vh, radius, safe);
    sx.x = home0.x;
    sy.x = home0.y;
    target = home0;
    publish();

    const leave = (): void => currentStage()?.pointerLeave();
    // Window resizes and rotations reach the probe; a scrolling address bar does not.
    const sizeWatch = new ResizeObserver(resize);
    sizeWatch.observe(probe!);
    addEventListener('pointermove', track);
    addEventListener('keydown', windowKeys);
    document.documentElement.addEventListener('pointerleave', leave);

    let blinkTimer = 0;
    const scheduleBlink = (): void => {
      blinkTimer = window.setTimeout(
        () => {
          blink = true;
          blinkTimer = window.setTimeout(() => {
            blink = false;
            scheduleBlink();
          }, 140);
        },
        2500 + Math.random() * 3000,
      );
    };
    scheduleBlink();

    return () => {
      sizeWatch.disconnect();
      removeEventListener('pointermove', track);
      removeEventListener('keydown', windowKeys);
      document.documentElement.removeEventListener('pointerleave', leave);
      clearTimeout(blinkTimer);
      cancelAnimationFrame(raf);
      hover(null);
      dock.open = false;
      gfx.place = { ...gfx.place, visible: false };
    };
  });
</script>

<div class="probe" bind:this={probe} aria-hidden="true"></div>

{#if !composer.open}<div class="band" aria-hidden="true" style:top="{bandTop}px"></div>{/if}

<div class="dock">
  <!-- The composer has its own controls: the menu steps aside while it is open. -->
  {#if !composer.open}
    <div class="corner" style:left="{beads.menu.x - BEAD / 2}px" style:top="{beads.menu.y - BEAD / 2}px">
      <MenuDrop bind:el={menuButton} expanded={dock.open} controls="menu-drawer" onclick={toggleMenu} />
    </div>
  {/if}

  {#if !composer.open}
    {#each BEADS as b (b.id)}
      <div class="corner" style:left="{beads[b.id].x - BEAD / 2}px" style:top="{beads[b.id].y - BEAD / 2}px">
        <GlassBead
          label={t(b.key)}
          data-rim=""
          data-bead={b.id}
          pressed={finder.mode === b.id}
          aria-pressed={b.id === 'help' ? undefined : finder.mode === b.id}
          onclick={() => bead(b.id)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={b.icon} /></svg>
        </GlassBead>
      </div>
    {/each}
  {/if}

  <button
    class="drop"
    type="button"
    bind:this={dropButton}
    aria-label={fill ? t('composer.pour') : t('dock.label')}
    data-fill={fill}
    style:visibility={covered ? 'hidden' : undefined}
    class:pulse={!dock.opened}
    style:--rim={(radius * 2) / hit}
    style:width="{hit}px"
    style:height="{hit}px"
    style:transform="translate({x - hit / 2}px, {y - hit / 2}px)"
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onclick={click}
  >
    <canvas bind:this={foreground.canvas} aria-hidden="true"></canvas>
    {#if dock.kids}
      <svg class="face" viewBox="-30 -30 60 60" aria-hidden="true">
        <!-- Light whites with a dark rim and dark pupils read on every tint, light or deep. -->
        <g class="eyes" class:blink>
          <ellipse class="white" cx="-10" cy="-7" rx="5.6" ry="6.6" />
          <ellipse class="white" cx="10" cy="-7" rx="5.6" ry="6.6" />
          <g class="pupils" style:transform="translate({eyes.x}px, {eyes.y}px)">
            <ellipse cx="-10" cy="-6.4" rx="3.3" ry="4" />
            <ellipse cx="10" cy="-6.4" rx="3.3" ry="4" />
          </g>
        </g>
        <path class="mouth-halo" d={mouthPath(dock.mood?.valence ?? 0.4)} transform="translate(0 9)" />
        <path class="mouth" d={mouthPath(dock.mood?.valence ?? 0.4)} transform="translate(0 9)" />
      </svg>
    {/if}
    {#if fill}<span class="plus" aria-hidden="true">+</span>{/if}
  </button>

  {#if dock.open && !composer.open}
    <MenuDrawer
      origin={{ top: beads.menu.y, right: vw - beads.menu.x }}
      onclose={closeMenu}
      onwhatnow={() => void openWhatNow()}
    />
  {/if}
</div>

{#if finder.mode && onHome}<FinderSheet above={vh - (dockPoint(vw, vh, radius, safe).y - radius) + 12} />{/if}

{#if boundaryUi.open}<BoundaryNow />{/if}

{#if whatNow}
  {#await import('./WhatNow.svelte') then { default: WhatNow }}
    <WhatNow concepts={whatNow.feelings.map((f) => f.conceptId)} entry={whatNow} onclose={() => (whatNow = null)} />
  {/await}
{/if}

{#if card}
  {#key card.id}
    <ConceptCard id={card.id} onchoose={card.choose && chooseFromCard} onclose={() => void closeCard()} />
  {/key}
{/if}

<style>
  .probe {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 100svh;
    visibility: hidden;
    pointer-events: none;
  }
  .band {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 4;
    pointer-events: none;
    background: linear-gradient(to top, rgb(255 255 255 / 0.13), rgb(255 255 255 / 0.04));
    backdrop-filter: blur(18px) saturate(1.15);
    mask-image: linear-gradient(to bottom, transparent, #000 43%);
  }
  .dock {
    position: fixed;
    inset: 0;
    z-index: 5;
    pointer-events: none;
  }
  .drop {
    z-index: 1;
    position: absolute;
    left: 0;
    top: 0;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--ink-0);
    pointer-events: auto;
    touch-action: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  /* Until the drop is first opened, a thin ring leaves his rim and only grows outward: "touch me". */
  .drop.pulse::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1.5px solid rgb(255 255 255 / 0.55);
    opacity: 0;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    .drop.pulse::before {
      animation: drop-pulse 3.2s var(--ease-out) 1s infinite;
    }
    /* --rim is Misty's diameter over the button's: scale 1 of him is the rim. */
    @keyframes drop-pulse {
      from {
        transform: scale(var(--rim));
        opacity: 0.55;
      }
      to {
        transform: scale(calc(var(--rim) * 1.45));
        opacity: 0;
      }
    }
  }
  /* "Pour it into me": a glass bead on Misty's right shoulder. */
  .plus {
    position: absolute;
    top: -2px;
    right: -2px;
    display: grid;
    place-items: center;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    font-size: 20px;
    font-weight: 600;
    line-height: 1;
    color: #fff;
    text-shadow: 0 1px 1.5px rgb(0 0 0 / 0.55);
    background: color-mix(in oklab, var(--ink-0) 45%, transparent);
    box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / 0.55);
    pointer-events: none;
  }
  .drop canvas {
    position: absolute;
    inset: -25%;
    width: 150%;
    height: 150%;
    pointer-events: none;
  }
  .face {
    position: relative;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .face ellipse {
    fill: currentColor;
  }
  .face .white {
    fill: rgb(255 255 255 / 0.94);
    stroke: currentColor;
    stroke-width: 1.4;
  }
  .face .mouth,
  .face .mouth-halo {
    fill: none;
    stroke-linecap: round;
  }
  .face .mouth {
    stroke: currentColor;
    stroke-width: 3.2;
  }
  .face .mouth-halo {
    stroke: rgb(255 255 255 / 0.85);
    stroke-width: 6.4;
  }
  .pupils {
    transition: transform var(--dur-fast) var(--ease-out);
  }
  .eyes ellipse {
    transform-box: fill-box;
    transform-origin: center;
    transition: transform var(--dur-instant);
  }
  .eyes.blink ellipse {
    transform: scaleY(0.12);
  }
  /* Holds one bead; the menu drawer grows out of the menu's. */
  .corner {
    position: absolute;
  }
  @media (prefers-reduced-motion: reduce) {
    .pupils {
      transition-duration: 0.01s !important;
      transition-delay: 0s !important;
    }
  }
</style>
