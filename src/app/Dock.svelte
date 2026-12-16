<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentRoute, openRoute } from './router.svelte';
  import { routeHref, shortcutKey, type Route } from './routes';
  import { currentStage, gfx } from './stage.svelte';
  import { dock, markOpened, readSafeInsets } from './dock-state.svelte';
  import { chooseSide } from './profile-state.svelte';
  import {
    menuLayout,
    clampToScreen,
    dockPoint,
    eyeOffset,
    mouthPath,
    placeLabels,
    rubberBand,
    sideAfterRelease,
    type Insets,
  } from './dock-math';
  import { DUR, EASE } from '../gfx/motion';
  import { stepSpring, type SpringState } from '../gfx/spring';
  import { REDUCED_MOTION } from '../gfx/tiers';
  import { seedOf, unit } from '../gfx/variation';
  import { dropShape } from './drop-style';
  import { variants } from './variants.svelte';
  import { chooserOf, conceptAt, conceptOfFocus, hint, type HintTarget } from './concept-hint.svelte';
  import ConceptCard from './ConceptCard.svelte';

  const ITEMS: { route: Route; key: MessageKey; color: string; icon: string }[] = [
    {
      route: 'tune',
      key: 'nav.tune',
      color: 'var(--c-calm)',
      icon: 'M4 8h9m4 0h3M4 16h3m4 0h9M16 8m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0M8 16m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0',
    },
    { route: 'log', key: 'nav.log', color: 'var(--c-approach)', icon: 'M12 5v14M5 12h14' },
    {
      route: 'body',
      key: 'nav.body',
      color: 'var(--c-obstacle)',
      icon: 'M12 5.5m-2.5 0a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M7 11h10M12 10v6M12 16l-3 5M12 16l3 5',
    },
    {
      route: 'journal',
      key: 'nav.journal',
      color: 'var(--c-connection)',
      icon: 'M6 4h11a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6zM6 4v16M10 9h5M10 13h5',
    },
    { route: 'city', key: 'nav.city', color: 'var(--c-loss)', icon: 'M4 20V10h6v10M10 20V4h6v16M16 20v-8h4v8M3 20h18' },
    {
      route: 'collection',
      key: 'nav.collection',
      color: 'var(--c-rejection)',
      icon: 'M3 19h18M8 8c-1.6 2-2.5 3.6-2.5 4.8a2.5 2.5 0 0 0 5 0C10.5 11.6 9.6 10 8 8zM16 5c-1.6 2-2.5 3.6-2.5 4.8a2.5 2.5 0 0 0 5 0C18.5 8.6 17.6 7 16 5z',
    },
    {
      route: 'sandbox',
      key: 'nav.sandbox',
      color: 'var(--c-mixed)',
      icon: 'M9 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M15 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
    },
    {
      route: 'settings',
      key: 'nav.settings',
      color: 'var(--c-social)',
      icon: 'M12 15a3 3 0 1 0 0-6a3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1',
    },
  ];

  /** Finger travel before a press becomes a drag, and the hold that becomes a long press. */
  const DRAG_SLOP = 8;
  const LONG_PRESS_MS = 500;
  const BUD_SIZE = 46;
  /** Each bud keeps its own outline and a slight size change (never under a 44 px target). */
  const BUD_LOOK = ITEMS.map((item) => {
    const seed = seedOf(item.route);
    return { shape: dropShape(seed), scale: 1 + unit(seed, 7) * 0.08 };
  });
  const BUD_SCALES = BUD_LOOK.map((l) => l.scale);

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
  let menu: HTMLElement | undefined = $state();
  const labelEls: HTMLElement[] = $state([]);
  let labelSizes = $state<{ w: number; h: number }[]>([]);

  const sx: SpringState = { x: 0, v: 0 };
  const sy: SpringState = { x: 0, v: 0 };
  let target = { x: 0, y: 0 };
  let dragging = false;
  let grab = { x: 0, y: 0 };
  let press: { x: number; y: number; moved: boolean; long: boolean; timer: number } | null = null;
  /** The click that follows a drag or a long press must not toggle the menu. */
  let swallowClick = false;
  /** The feeling under the dragged drop. */
  let over: HintTarget | null = null;
  /** The card came from a drag: closing it hands the focus back to Misty. */
  let cardFromDrag = false;
  let raf = 0;
  let lastFrame = 0;

  const radius = $derived(gfx.params.radius);
  const hit = $derived(Math.max(radius * 2.2, 48));
  const home = $derived(dockPoint(dock.side, vw, vh, radius, safe));
  const layout = $derived(menuLayout(variants.menu, dock.side, BUD_SCALES, home, vw, vh, safe.top));
  const buds = $derived(layout.map((b) => b.at));
  /** Label offsets from their buds: outward, then pushed apart so none collide or clip. */
  const labelOffsets = $derived.by(() => {
    if (labelSizes.length !== ITEMS.length) return null;
    const budBoxes = buds.map((b, i) => ({ ...b, w: BUD_SIZE * layout[i]!.scale, h: BUD_SIZE * layout[i]!.scale }));
    // A label scales with its bud (the offset too): place it at its drawn size, undo the scale on the offset.
    const s = (i: number): number => layout[i]!.scale;
    const labels = labelSizes.map(({ w, h }, i) => ({ bud: budBoxes[i]!, dir: layout[i]!.dir, w: w * s(i), h: h * s(i) }));
    const obstacles = [...budBoxes, { ...home, w: radius * 2, h: radius * 2 }];
    return placeLabels(labels, obstacles, vw, vh).map((p, i) => ({
      x: (p.x - buds[i]!.x) / s(i),
      y: (p.y - buds[i]!.y) / s(i),
    }));
  });
  const eyes = $derived(eyeOffset(pointer.x - x, pointer.y - y, radius * 0.1));

  const reduced = (): boolean => matchMedia(REDUCED_MOTION).matches;

  const publish = (): void => {
    x = sx.x;
    y = sy.x;
    gfx.place = { visible: true, x, y };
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
    const settled =
      Math.hypot(sx.x - target.x, sy.x - target.y) < 0.2 && Math.hypot(sx.v, sy.v) < 2 && !dragging;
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
    if (!raf) {
      lastFrame = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  // Resizes and a change of hand send the drop home; the springs carry it there.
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
    const timer = window.setTimeout(() => {
      if (!press || press.moved) return;
      press.long = true;
      openQuickLog();
    }, LONG_PRESS_MS);
    press = { x: e.clientX, y: e.clientY, moved: false, long: false, timer };
  }

  function move(e: PointerEvent): void {
    if (!press || press.long) return;
    if (!press.moved && Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_SLOP) {
      press.moved = true;
      clearTimeout(press.timer);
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
    clearTimeout(press.timer);
    const was = press;
    press = null;
    currentStage()?.release();
    if (was.moved || was.long) swallowClick = true;
    if (!dragging) return;
    dragging = false;
    const target = over;
    hover(null);
    // Dropped on a feeling he tells about it and goes back home; no side switch.
    if (target) {
      openCard(target, true);
      follow(home);
      return;
    }
    const side = sideAfterRelease(sx.x, sx.v, vw);
    if (side !== dock.side) {
      void chooseSide(side);
      navigator.vibrate?.(10);
    }
    follow(dockPoint(side, vw, vh, radius, safe));
  }

  function click(): void {
    if (swallowClick) {
      swallowClick = false;
      return;
    }
    if (dock.open) closeMenu();
    else void openMenu();
  }

  async function openMenu(): Promise<void> {
    labelSizes = labelEls.map((el) => ({ w: el.offsetWidth, h: el.offsetHeight }));
    dock.open = true;
    markOpened();
    await tick();
    menu?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }

  function closeMenu(refocus = false): void {
    if (!dock.open) return;
    dock.open = false;
    if (refocus) dropButton?.focus();
  }

  /** Long press on the drop opens the quick log. */
  function openQuickLog(): void {
    markOpened();
    navigator.vibrate?.(10);
    goTo('log', { x, y }, 'var(--c-approach)');
  }

  /** The chosen bud grows and floods the screen, the view changes under it, the liquid drains. */
  function goTo(route: Route, from: { x: number; y: number }, color: string): void {
    closeMenu();
    if (reduced()) {
      openRoute(route);
      return;
    }
    const el = document.createElement('div');
    el.className = 'dock-flood';
    el.style.background = `color-mix(in oklab, ${color} 65%, var(--ink-0))`;
    document.body.append(el);
    const reach = Math.hypot(Math.max(from.x, vw - from.x), Math.max(from.y, vh - from.y)) + 24;
    const clip = (r: number): string => `circle(${r}px at ${from.x}px ${from.y}px)`;
    el.animate([{ clipPath: clip(BUD_SIZE / 2) }, { clipPath: clip(reach) }], {
      duration: DUR.pour,
      easing: EASE.inOut,
      fill: 'forwards',
    })
      .finished.then(() => {
        openRoute(route);
        return el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: DUR.pour, fill: 'forwards' }).finished;
      })
      .catch(() => {})
      .finally(() => el.remove());
  }

  function choose(e: MouseEvent, item: (typeof ITEMS)[number]): void {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    goTo(item.route, { x: r.left + r.width / 2, y: r.top + r.height / 2 }, item.color);
  }

  function menuKeys(e: KeyboardEvent): void {
    const list = [...(menu?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const at = list.indexOf(document.activeElement as HTMLElement);
    const to = (i: number): void => {
      e.preventDefault();
      list[(i + list.length) % list.length]?.focus();
    };
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') to(at + 1);
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') to(at - 1);
    else if (e.key === 'Home') to(0);
    else if (e.key === 'End') to(list.length - 1);
    else if (e.key === 'Escape') {
      e.preventDefault();
      closeMenu(true);
    }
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
    if (e.key === 'Escape' && dock.open) closeMenu(true);
    if (e.key === '?' && !card && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      const target = conceptOfFocus(document.activeElement);
      if (target) {
        e.preventDefault();
        openCard(target, false);
      }
    }
  }

  function menuFocusOut(e: FocusEvent): void {
    const next = e.relatedTarget as Node | null;
    if (next && !menu?.contains(next) && next !== dropButton) closeMenu();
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
    const home0 = dockPoint(dock.side, vw, vh, radius, safe);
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
      if (press) clearTimeout(press.timer);
      cancelAnimationFrame(raf);
      hover(null);
      dock.open = false;
      gfx.place = { ...gfx.place, visible: false };
    };
  });
</script>

<svg class="defs" width="0" height="0" aria-hidden="true" focusable="false">
  <filter id="dock-goo">
    <feGaussianBlur in="SourceGraphic" stdDeviation="6" />
    <feColorMatrix values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
  </filter>
</svg>

<div class="probe" bind:this={probe} aria-hidden="true"></div>

<div class="dock" data-side={dock.side} data-menu={variants.menu} data-misty={variants.misty} class:open={dock.open}>
  {#if dock.open}
    <div class="scrim" onpointerdown={() => closeMenu()} aria-hidden="true"></div>
  {/if}

  <div class="goo" aria-hidden="true">
    {#each ITEMS as item, i (item.route)}
      <span
        class="blob"
        style:--cx="{home.x - BUD_SIZE / 2}px"
        style:--cy="{home.y - BUD_SIZE / 2}px"
        style:--bx="{buds[i]!.x - BUD_SIZE / 2}px"
        style:--by="{buds[i]!.y - BUD_SIZE / 2}px"
        style:--i={i}
        style:--shape={BUD_LOOK[i]!.shape}
        style:--s={layout[i]!.scale}
        style:--depth={layout[i]!.depth}
        style:background={item.color}
      ></span>
    {/each}
  </div>

  <div
    class="menu"
    id="dock-menu"
    role="menu"
    aria-label={t('app.name')}
    tabindex="-1"
    bind:this={menu}
    onkeydown={menuKeys}
    onfocusout={menuFocusOut}
  >
    {#each ITEMS as item, i (item.route)}
      <a
        class="bud"
        role="menuitem"
        tabindex="-1"
        href={routeHref(item.route)}
        aria-current={currentRoute() === item.route ? 'page' : undefined}
        aria-keyshortcuts={shortcutKey(item.route)}
        style:--cx="{home.x - BUD_SIZE / 2}px"
        style:--cy="{home.y - BUD_SIZE / 2}px"
        style:--bx="{buds[i]!.x - BUD_SIZE / 2}px"
        style:--by="{buds[i]!.y - BUD_SIZE / 2}px"
        style:--i={i}
        style:--shape={BUD_LOOK[i]!.shape}
        style:--s={layout[i]!.scale}
        style:--depth={layout[i]!.depth}
        style:--ox="{labelOffsets?.[i]?.x ?? 0}px"
        style:--oy="{labelOffsets?.[i]?.y ?? 0}px"
        onclick={(e) => choose(e, item)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.icon} /></svg>
        <span class="label" bind:this={labelEls[i]}>{t(item.key)}{#if shortcutKey(item.route)}<kbd aria-hidden="true">{shortcutKey(item.route)}</kbd>{/if}</span>
      </a>
    {/each}
  </div>

  <button
    class="drop"
    type="button"
    bind:this={dropButton}
    aria-label={t('dock.label')}
    aria-haspopup="menu"
    aria-expanded={dock.open}
    aria-controls="dock-menu"
    data-side={dock.side}
    class:pulse={!dock.opened}
    style:width="{hit}px"
    style:height="{hit}px"
    style:transform="translate({x - hit / 2}px, {y - hit / 2}px)"
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onclick={click}
  >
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
        <ellipse class="blush" cx="-17" cy="5" rx="4.6" ry="2.6" />
        <ellipse class="blush" cx="17" cy="5" rx="4.6" ry="2.6" />
        <path class="mouth-halo" d={mouthPath(dock.mood?.valence ?? 0.4)} transform="translate(0 9)" />
        <path class="mouth" d={mouthPath(dock.mood?.valence ?? 0.4)} transform="translate(0 9)" />
      </svg>
    {/if}
  </button>
</div>

{#if card}
  {#key card.id}
    <ConceptCard id={card.id} onchoose={card.choose && chooseFromCard} onclose={() => void closeCard()} />
  {/key}
{/if}

<style>
  /* Out of the flow: an inline svg, even 0x0, adds a line below the page and a scrollbar. */
  .defs {
    position: absolute;
  }
  .probe {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 100svh;
    visibility: hidden;
    pointer-events: none;
  }
  .dock {
    position: fixed;
    inset: 0;
    z-index: 5;
    pointer-events: none;
  }
  .drop {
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
  /* Until the drop is first opened, a soft ring keeps leaving it: "touch me". */
  .drop.pulse::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 2px solid rgb(255 255 255 / 0.55);
    opacity: 0;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: no-preference) {
    .drop.pulse::before {
      animation: drop-pulse 2.4s var(--ease-out) 1s infinite;
    }
    @keyframes drop-pulse {
      from {
        transform: scale(0.46);
        opacity: 0.8;
      }
      to {
        transform: scale(1.15);
        opacity: 0;
      }
    }
  }
  .face {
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
  .scrim {
    position: absolute;
    inset: 0;
    pointer-events: auto;
    background: oklch(0.1 0.02 265 / 0.25);
  }
  :global(.dock-flood) {
    position: fixed;
    inset: 0;
    z-index: 50;
    pointer-events: none;
  }

  .goo {
    position: absolute;
    inset: 0;
    filter: url(#dock-goo);
    visibility: hidden;
    transition: visibility 0s linear calc(var(--dur-pour) + 90ms);
  }
  .open .goo {
    visibility: visible;
    transition-delay: 0s;
  }
  .blob,
  .bud {
    position: absolute;
    left: 0;
    top: 0;
    width: 46px;
    height: 46px;
    border-radius: var(--shape);
    transform: translate(var(--cx), var(--cy)) scale(0.3);
    opacity: 0;
    transition:
      transform var(--dur-pour) var(--ease-spring) calc((7 - var(--i)) * 18ms),
      opacity var(--dur-fast) linear calc((7 - var(--i)) * 18ms);
  }
  .open .blob,
  .open .bud {
    transform: translate(var(--bx), var(--by)) scale(var(--s));
    opacity: 1;
    transition-delay: calc(var(--i) * 45ms);
  }
  .menu {
    position: absolute;
    inset: 0;
    outline: none;
    visibility: hidden;
    transition: visibility 0s linear calc(var(--dur-pour) + 90ms);
  }
  .open .menu {
    visibility: visible;
    transition-delay: 0s;
  }
  .bud {
    display: grid;
    place-items: center;
    /* White icons with a soft dark shade read on every bud tint, light or deep. */
    color: #fff;
    text-decoration: none;
    pointer-events: auto;
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.75) 0 9%, transparent 22%),
      radial-gradient(circle at 50% 60%, transparent 55%, rgb(255 255 255 / 0.35) 100%);
    box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / 0.35);
    -webkit-tap-highlight-color: transparent;
  }
  .bud svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.55));
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .bud[aria-current='page'] {
    box-shadow: inset 0 0 0 2.5px var(--text);
  }
  .label {
    position: absolute;
    /* Placed by placeLabels: outward from the drop, never colliding or clipped. */
    left: 50%;
    top: 50%;
    translate: calc(-50% + var(--ox)) calc(-50% + var(--oy));
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
    background: color-mix(in oklab, var(--ink-0) 72%, transparent);
    color: var(--text);
    font-size: var(--fs-0);
    white-space: nowrap;
    opacity: 0;
    transition: opacity var(--dur-fast) linear;
  }
  /* The letter shortcut shows only where a keyboard is likely. */
  kbd {
    display: none;
    margin-left: 0.45rem;
    padding: 0 0.35rem;
    border: 1px solid rgb(255 255 255 / 0.35);
    border-radius: 0.35rem;
    font: inherit;
    font-size: 0.8em;
    color: var(--text-dim);
  }
  @media (pointer: fine) {
    kbd {
      display: inline;
    }
  }
  .open .label {
    opacity: 1;
    transition-duration: var(--dur-base);
    transition-delay: calc(var(--i) * 45ms + var(--dur-fast));
  }

  /* Misty B: small dark eyes on clear glass. C: larger friendly eyes and a soft blush. */
  .face .blush {
    display: none;
    fill: oklch(0.74 0.13 12 / 0.55);
  }
  .dock[data-misty='B'] .face .white {
    opacity: 0;
  }
  .dock[data-misty='B'] .pupils ellipse {
    scale: 0.72;
    fill: oklch(0.18 0.02 265);
  }
  .dock[data-misty='C'] .eyes ellipse {
    scale: 1.2;
  }
  .dock[data-misty='C'] .face .blush {
    display: inline;
  }

  /* Menu C: far buds are smaller with a softer icon, each bud settles with a wobble. */
  .dock[data-menu='C'] .bud svg {
    filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.55)) blur(calc((1 - var(--depth)) * 0.9px));
  }
  @media (prefers-reduced-motion: no-preference) {
    .dock[data-menu='C'].open .blob,
    .dock[data-menu='C'].open .bud {
      animation: bud-wobble 0.9s var(--ease-out) calc(var(--i) * 45ms + var(--dur-pour) * 0.6) both;
    }
    @keyframes bud-wobble {
      25% {
        scale: 1.1 0.9;
      }
      50% {
        scale: 0.94 1.06;
      }
      75% {
        scale: 1.03 0.97;
      }
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .blob,
    .bud,
    .label,
    .pupils {
      transition-duration: 0.01s !important;
      transition-delay: 0s !important;
    }
  }
</style>
