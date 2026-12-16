<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentRoute, openRoute } from './router.svelte';
  import { routeHref, shortcutKey, type Route } from './routes';
  import { currentStage, gfx } from './stage.svelte';
  import { dock, readSafeInsets } from './dock-state.svelte';
  import { OWNER_ID } from '../domain/profile';
  import { session } from './session.svelte';
  import { BEAD, beadPoints, clampToScreen, dockPoint, eyeOffset, mouthPath, rubberBand, type Insets } from './dock-math';
  import { stepSpring, type SpringState } from '../gfx/spring';
  import { MISTY_SCALE } from './composer-math';
  import { composer, composerGeometry, composing, openComposer, openSearch, pourMarked } from './composer-state.svelte';
  import { pourable } from '../domain/composer';
  import { chooserOf, conceptAt, conceptOfFocus, hint, type HintTarget } from './concept-hint.svelte';
  import ConceptCard from './ConceptCard.svelte';

  /** The menu: the profile, the journal, the sandbox, top to bottom. */
  const ITEMS: { route: Route; key: MessageKey | null; color: string; icon: string }[] = [
    {
      route: 'me',
      key: null,
      color: 'var(--c-calm)',
      icon: 'M12 8m-3.5 0a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0M5 20c0-4 3.2-6 7-6s7 2 7 6',
    },
    {
      route: 'journal',
      key: 'nav.journal',
      color: 'var(--c-connection)',
      icon: 'M6 4h11a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H6zM6 4v16M10 9h5M10 13h5',
    },
    {
      route: 'sandbox',
      key: 'nav.sandbox',
      color: 'var(--c-mixed)',
      icon: 'M9 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0M15 12m-5 0a5 5 0 1 0 10 0a5 5 0 1 0-10 0',
    },
  ];

  /** Glass beads in Misty's row on home: two ways into the search panel, and help. */
  const BEADS = [
    { id: 'search', key: 'composer.search.label', icon: 'M10.5 10.5m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5' },
    { id: 'filter', key: 'home.bead.filter', icon: 'M4 6h16M7 12h10M10 18h4' },
    { id: 'help', key: 'nav.help', icon: 'M9.2 9a2.9 2.9 0 1 1 3.9 2.7c-.7.3-1.1.9-1.1 1.6v.7M12 17.5v.01' },
  ] as const;

  /** The first item names the profile in use. */
  const labelOf = (key: MessageKey | null): string =>
    key ? t(key) : session.profile.id === OWNER_ID && !session.profile.name ? t('profiles.me') : session.profile.name;

  /** Finger travel before a press becomes a drag. */
  const DRAG_SLOP = 8;
  /** Gap between the menu button and the screen edge, CSS px. */
  const MENU_INSET = 8;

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
  let menuButton: HTMLButtonElement | undefined = $state();

  const sx: SpringState = { x: 0, v: 0 };
  const sy: SpringState = { x: 0, v: 0 };
  /** Misty's size: shrinks while the composer is open. */
  const ss: SpringState = { x: 1, v: 0 };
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
  const hit = $derived(Math.max(radius * 2.2 * (composing() ? MISTY_SCALE : 1), 48));
  /** While the composer is open Misty glides toward the centre. */
  const home = $derived(composing() ? composerGeometry().misty : dockPoint(vw, vh, radius, safe));
  const eyes = $derived(eyeOffset(pointer.x - x, pointer.y - y, radius * 0.1));
  const beads = $derived(beadPoints(dockPoint(vw, vh, radius, safe), radius, vw, safe));

  function bead(id: (typeof BEADS)[number]['id']): void {
    closeMenu();
    if (id === 'help') openRoute('help');
    else openSearch(id === 'search' ? 'questions' : 'filter');
  }

  /** Misty asks to be filled while a pourable drop is marked. */
  const fill = $derived(composing() && pourable(composer.marked));

  $effect(() => {
    composer.screen = { vw, vh, safe };
  });

  const publish = (): void => {
    x = sx.x;
    y = sy.x;
    gfx.place = { visible: true, x, y };
    gfx.shrink = ss.x;
  };

  /** Spring follow: stiff while a finger holds the drop, loose and jelly once it is let go. */
  function frame(now: number): void {
    raf = 0;
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const k = dragging ? 520 : 120;
    const c = 2 * (dragging ? 0.85 : 0.5) * Math.sqrt(k);
    const size = composing() ? MISTY_SCALE : 1;
    for (let i = 0; i < 4; i++) {
      stepSpring(sx, target.x, k, c, dt / 4);
      stepSpring(sy, target.y, k, c, dt / 4);
      stepSpring(ss, size, 120, 2 * 0.6 * Math.sqrt(120), dt / 4);
      // A fling stretches only a little past the edge: the band eats the outward speed.
      const band = rubberBand({ x: sx.x, y: sy.x }, vw, vh, radius);
      if (band.x !== sx.x) [sx.x, sx.v] = [band.x, (band.x - sx.x) * sx.v > 0 ? sx.v : 0];
      if (band.y !== sy.x) [sy.x, sy.v] = [band.y, (band.y - sy.x) * sy.v > 0 ? sy.v : 0];
    }
    publish();
    const settled =
      Math.hypot(sx.x - target.x, sy.x - target.y) < 0.2 &&
      Math.hypot(sx.v, sy.v) < 2 &&
      Math.abs(ss.x - size) < 0.002 &&
      Math.abs(ss.v) < 0.01 &&
      !dragging;
    if (settled) {
      sx.x = target.x;
      sy.x = target.y;
      ss.x = size;
      sx.v = sy.v = ss.v = 0;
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

  async function toggleMenu(): Promise<void> {
    if (dock.open) return closeMenu();
    dock.open = true;
    await tick();
    menu?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
  }

  function closeMenu(refocus = false): void {
    if (!dock.open) return;
    dock.open = false;
    if (refocus) menuButton?.focus();
  }

  function choose(e: MouseEvent, item: (typeof ITEMS)[number]): void {
    if (e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    closeMenu();
    openRoute(item.route);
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
    if (next && !menu?.contains(next) && next !== menuButton) closeMenu();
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

<div class="dock" class:open={dock.open}>
  {#if dock.open}
    <div class="scrim" onpointerdown={() => closeMenu()} aria-hidden="true"></div>
  {/if}

  <!-- The composer has its own controls: the menu steps aside while it is open. -->
  {#if !composer.open}
  <div
    class="corner"
    style:top="{safe.top + MENU_INSET}px"
    style:right="{safe.right + MENU_INSET}px"
  >
    <button
      class="burger"
      type="button"
      bind:this={menuButton}
      aria-label={t('menu.label')}
      aria-haspopup="menu"
      aria-expanded={dock.open}
      aria-controls="dock-menu"
      onclick={() => void toggleMenu()}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
    </button>

    <div
      class="menu"
      id="dock-menu"
      role="menu"
      aria-label={t('menu.label')}
      tabindex="-1"
      bind:this={menu}
      onkeydown={menuKeys}
      onfocusout={menuFocusOut}
    >
      {#each ITEMS as item, i (item.route)}
        <a
          class="item"
          role="menuitem"
          tabindex="-1"
          href={routeHref(item.route)}
          aria-current={currentRoute() === item.route ? 'page' : undefined}
          aria-keyshortcuts={shortcutKey(item.route)}
          style:--i={i}
          onclick={(e) => choose(e, item)}
        >
          <span class="bud" style:background={item.color}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={item.icon} /></svg></span>
          <span class="label">{labelOf(item.key)}{#if shortcutKey(item.route)}<kbd aria-hidden="true">{shortcutKey(item.route)}</kbd>{/if}</span>
        </a>
      {/each}
    </div>
  </div>
  {/if}

  {#if !composer.open && currentRoute() === ''}
    {#each BEADS as b (b.id)}
      <button
        class="bead"
        type="button"
        data-bead={b.id}
        aria-label={t(b.key)}
        style:left="{beads[b.id].x - BEAD / 2}px"
        style:top="{beads[b.id].y - BEAD / 2}px"
        onclick={() => bead(b.id)}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={b.icon} /></svg>
      </button>
    {/each}
  {/if}

  <button
    class="drop"
    type="button"
    bind:this={dropButton}
    aria-label={fill ? t('composer.pour') : t('dock.label')}
    data-fill={fill}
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
        <path class="mouth-halo" d={mouthPath(dock.mood?.valence ?? 0.4)} transform="translate(0 9)" />
        <path class="mouth" d={mouthPath(dock.mood?.valence ?? 0.4)} transform="translate(0 9)" />
      </svg>
    {/if}
    {#if fill}<span class="plus" aria-hidden="true">+</span>{/if}
  </button>
</div>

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

  /* The menu button sits top right; the cascade opens below it. */
  .corner {
    position: absolute;
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 0.6rem;
  }
  .bead {
    position: absolute;
    width: 44px;
    height: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 50%;
    background: color-mix(in oklab, var(--ink-0) 35%, transparent);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.25);
    backdrop-filter: blur(6px);
    color: var(--text);
    pointer-events: auto;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .burger {
    width: 44px;
    height: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    border: 1px solid rgb(255 255 255 / 0.3);
    border-radius: 50%;
    background: color-mix(in oklab, var(--ink-0) 60%, transparent);
    color: var(--text);
    pointer-events: auto;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.9;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .menu {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    outline: none;
    visibility: hidden;
    transition: visibility 0s linear calc(var(--dur-base) + 120ms);
  }
  .open .menu {
    visibility: visible;
    transition-delay: 0s;
  }
  .item {
    display: flex;
    flex-direction: row-reverse;
    align-items: center;
    gap: 0.6rem;
    min-height: 44px;
    color: var(--text);
    text-decoration: none;
    pointer-events: auto;
    -webkit-tap-highlight-color: transparent;
    opacity: 0;
    transform: translateY(-10px) scale(0.9);
    transition:
      transform var(--dur-base) var(--ease-spring) calc((2 - var(--i)) * 40ms),
      opacity var(--dur-fast) linear calc((2 - var(--i)) * 40ms);
  }
  .open .item {
    opacity: 1;
    transform: none;
    transition-delay: calc(var(--i) * 60ms);
  }
  .bud {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    /* White icons with a soft dark shade read on every tint, light or deep. */
    color: #fff;
    background-image:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.75) 0 9%, transparent 22%),
      radial-gradient(circle at 50% 60%, transparent 55%, rgb(255 255 255 / 0.35) 100%);
    box-shadow: inset 0 0 0 1.5px rgb(255 255 255 / 0.35);
  }
  .bud svg {
    filter: drop-shadow(0 1px 1.5px rgb(0 0 0 / 0.55));
  }
  .item[aria-current='page'] .bud {
    box-shadow: inset 0 0 0 2.5px var(--text);
  }
  .label {
    padding: 0.2rem 0.6rem;
    border-radius: 999px;
    background: color-mix(in oklab, var(--ink-0) 72%, transparent);
    font-size: var(--fs-0);
    white-space: nowrap;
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

  @media (prefers-reduced-motion: reduce) {
    .item,
    .pupils {
      transition-duration: 0.01s !important;
      transition-delay: 0s !important;
    }
  }
</style>
