<script lang="ts">
  import { ICON } from './icons';
  import { onMount, untrack } from 'svelte';
  import { t } from './i18n.svelte';
  import { currentRoute, openRoute } from './router.svelte';
  import { helpHref } from './routes';
  import MistySurface, { pigments } from './MistySurface.svelte';
  import { currentStage, gfx } from './stage.svelte';
  import { dock, readSafeInsets } from './dock-state.svelte';
  import { activeId, isGuest, isChildSession } from './session.svelte';
  import { menuKinds } from '../domain/composer';
  import { featureOn } from './profile-state.svelte';
  import { CYCLE_ICON, DIARY_ICON, KIND_ICON } from './record-kinds';
  import type { MessageKey } from './i18n.svelte';
  import type { MenuBead } from './MistyMenu.svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import type { Entry } from '../domain/entry';
  import { BEAD, beadPoints, dockPoint, eyeOffset, mouthPath, rubberBand, type Insets } from './dock-math';
  import { stepSpring, type SpringState } from '../gfx/spring';
  import { composer, composerGeometry, composing, finder, openComposerOn, toggleFinder } from './composer-state.svelte';
  import { chooserOf, conceptOfFocus } from './concept-hint.svelte';
  import ConceptCard from './ConceptCard.svelte';
  import { installLongPress } from './press';
  import GlassBead from './GlassBead.svelte';
  import { GAMES_BEAD, TOGGLE_BEADS } from './footer-beads';
  import MenuDrawer from './MenuDrawer.svelte';
  import MistyMenu from './MistyMenu.svelte';
  import BoundaryNow from './BoundaryNow.svelte';
  import FinderSheet from './FinderSheet.svelte';
  import { BeadTip } from './hover-tip.svelte';
  import HoverTip from './HoverTip.svelte';
  import { boundaryUi } from './boundary-state.svelte';

  const BEADS = TOGGLE_BEADS;
  const GAMES_ICON = GAMES_BEAD.icon;
  /** Each bead's purpose over it on a longer mouse rest or a held finger; the row stays warm from bead to bead. */
  const hint = new BeadTip();
  $effect(() => () => hint.stop());
  const tipOn = (e: PointerEvent): void => hint.hover(e);
  const tipOff = (e: PointerEvent): void => hint.leave(e);
  /** The games its menu offers, one bead each; a new game adds a line. */
  const GAMES = [
    { id: 'cards', key: 'games.cards', icon: ICON.cards, route: 'talk' },
  ] as const;

  /** Misty's beads: exactly the record kinds the composer offers the profile. */
  const kindBeads = $derived<MenuBead[]>(
    menuKinds(isChildSession(), false, isGuest(), featureOn('sex'), featureOn('partner'), featureOn('diary'), featureOn('cycle')).map((kind) => ({
      id: kind,
      label: t(`quick.kind.${kind}` as MessageKey),
      icon: kind === 'diary' ? DIARY_ICON : kind === 'cycle' ? CYCLE_ICON : KIND_ICON[kind],
      run: () => (kind === 'body' || kind === 'cycle' ? openRoute(kind) : openComposerOn(kind)),
    })),
  );
  const gameBeads = $derived<MenuBead[]>(GAMES.map((g) => ({ id: g.id, label: t(g.key), icon: g.icon, run: () => openRoute(g.route) })));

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
  let pointer = $state<{ x: number; y: number } | null>(null);
  let blink = $state(false);

  const sx: SpringState = { x: 0, v: 0 };
  const sy: SpringState = { x: 0, v: 0 };
  let target = { x: 0, y: 0 };
  let raf = 0;
  let lastFrame = 0;

  const radius = $derived(gfx.params.radius);
  const hit = $derived(Math.max(radius * 2.2, 48));
  /** While the composer is open Misty springs up to the talk position. */
  const home = $derived(composing() ? composerGeometry().misty : dockPoint(vw, vh, radius, safe));
  const eyes = $derived(pointer ? eyeOffset(pointer.x - x, pointer.y - y, 1.25) : { x: 0, y: 0 });
  const beads = $derived(beadPoints(dockPoint(vw, vh, radius, safe), radius, vw, safe));
  /** The footer band starts a little above the row. */
  const bandTop = $derived(dockPoint(vw, vh, radius, safe).y - radius - 44);
  const onHome = $derived(currentRoute() === '');

  type BeadId = (typeof BEADS)[number]['id'];
  const beadOn = (id: BeadId): boolean => (id === 'search' ? finder.open : currentRoute() === id);

  /**
   * A footer bead is a toggle: the first tap opens its view and remembers the route it came
   * from, the second goes back there; another bead switches and keeps the first route.
   */
  function bead(id: BeadId): void {
    closeMenu();
    dock.quick = null;
    if (beadOn(id)) {
      const back = dock.returnTo;
      dock.returnTo = null;
      finder.open = false;
      const to = back ?? (id === 'search' ? currentRoute() : '');
      if (to !== currentRoute()) openRoute(to);
      return;
    }
    if (!BEADS.some((b) => beadOn(b.id))) dock.returnTo = currentRoute();
    finder.open = false;
    if (id !== 'search') return openRoute(id);
    // The finder lives on home: from another route the bead goes there with it open.
    if (!onHome) openRoute('');
    toggleFinder();
  }

  // Going elsewhere than a toggle's view (header, menu, back) turns the toggle off without a return.
  $effect(() => {
    const route = currentRoute();
    const toggled = route === 'journal' || route === 'help' || finder.open;
    if (!toggled) untrack(() => (dock.returnTo = null));
  });

  // The finder belongs to home.
  $effect(() => {
    if (!onHome) finder.open = false;
  });

  /** A full-screen composer panel covers the talk position: Misty steps out of its way. */
  const covered = $derived(composer.panel === 'body' || composer.panel === 'meaning');

  $effect(() => {
    composer.screen = { vw, vh, safe };
  });

  const publish = (): void => {
    x = sx.x;
    y = sy.x;
    gfx.place = { visible: !dock.open, x, y, pigments: composer.open ? [] : pigments };
  };

  /** Travel between the dock and the composer. */
  function frame(now: number): void {
    raf = 0;
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const k = 120;
    const c = 2 * 0.75 * Math.sqrt(k);
    for (let i = 0; i < 4; i++) {
      stepSpring(sx, target.x, k, c, dt / 4);
      stepSpring(sy, target.y, k, c, dt / 4);
      // A fling stretches only a little past the edge: the band eats the outward speed.
      const band = rubberBand({ x: sx.x, y: sy.x }, vw, vh, radius);
      if (band.x !== sx.x) [sx.x, sx.v] = [band.x, (band.x - sx.x) * sx.v > 0 ? sx.v : 0];
      if (band.y !== sy.x) [sy.x, sy.v] = [band.y, (band.y - sy.x) * sy.v > 0 ? sy.v : 0];
    }
    publish();
    const settled = Math.hypot(sx.x - target.x, sy.x - target.y) < 0.2 && Math.hypot(sx.v, sy.v) < 2;
    if (settled) {
      sx.x = target.x;
      sy.x = target.y;
      sx.v = sy.v = 0;
      publish();
    } else {
      raf = requestAnimationFrame(frame);
    }
  }

  function follow(to: { x: number; y: number }, snap = false): void {
    target = to;
    // Reduced motion and the still tier: Misty steps to his place without a spring.
    if (snap || gfx.tier === 'static') {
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

  // Layout changes track the row immediately. Only an intentional mode change travels.
  let previousMode = composing();
  $effect(() => {
    const mode = composing();
    const destination = home;
    untrack(() => follow(destination, mode === previousMode));
    previousMode = mode;
  });

  // The drop wears the color of the latest entry.
  $effect(() => {
    if (dock.mood) gfx.params.tintHue = dock.mood.hue;
  });

  function down(e: PointerEvent): void {
    hint.hide();
    if (e.button === 0) currentStage()?.pressAt(x, y);
  }

  function up(): void {
    currentStage()?.release();
  }

  /** A tap on Misty (his record kinds) or the games bead builds its bead menu, or closes it; in the composer Misty only watches. */
  function toggleQuick(which: 'kinds' | 'games'): void {
    if (composer.open) return;
    closeMenu();
    dock.quick = dock.quick === which ? null : which;
  }

  /** Closing gives the focus back to the toggle that opened the menu. */
  function closeQuick(refocus: boolean): void {
    const which = dock.quick;
    dock.quick = null;
    if (refocus) document.querySelector<HTMLElement>(which === 'games' ? '[data-bead="games"]' : '.dock .drop')?.focus();
  }

  /** The menu bead lives in the page header; the drawer is poured from its centre. */
  const menuButton = (): HTMLElement | null => document.querySelector<HTMLElement>('[data-testid="menu-drop"]');

  function menuOrigin(): { top: number; right: number } {
    const r = menuButton()?.getBoundingClientRect();
    return r ? { top: r.top + r.height / 2, right: vw - (r.left + r.width / 2) } : { top: 0, right: 0 };
  }

  function closeMenu(refocus = false): void {
    if (!dock.open) return;
    dock.open = false;
    if (refocus) menuButton()?.focus();
  }

  // Misty is drawn on the canvas: he leaves it while the menu is open.
  $effect(() => {
    const visible = !dock.open;
    untrack(() => (gfx.place = { ...gfx.place, visible }));
  });

  /** What now from the menu reads the latest entry's feelings; without one, its help page. */
  let whatNow = $state<Entry | null>(null);

  async function openWhatNow(): Promise<void> {
    const [latest] = await listEntries(await getDb(), activeId());
    if (latest) whatNow = latest;
    else location.hash = helpHref('what_now');
  }

  let card = $state<{ id: string; choose: (() => void) | null } | null>(null);

  function chooseFromCard(): void {
    const choose = card?.choose;
    card = null;
    choose?.();
  }

  /** A long press on a feeling drop opens its card, like `?` on a focused one. */
  function hold(el: HTMLElement): void {
    if (!card && el.dataset.concept) card = { id: el.dataset.concept, choose: chooserOf({ id: el.dataset.concept, el }) };
  }

  function windowKeys(e: KeyboardEvent): void {
    if (e.key === '?' && !card && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
      const target = conceptOfFocus(document.activeElement);
      if (target) {
        e.preventDefault();
        card = { id: target.id, choose: chooserOf(target) };
      }
    }
  }

  function track(e: PointerEvent): void {
    currentStage()?.pointerMove(e.clientX, e.clientY, e.pointerType === 'mouse');
    if (featureOn('faces')) pointer = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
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

    const leave = (): void => {
      pointer = null;
      currentStage()?.pointerLeave();
    };
    // Window resizes and rotations reach the probe; a scrolling address bar does not.
    const sizeWatch = new ResizeObserver(resize);
    sizeWatch.observe(probe!);
    addEventListener('pointermove', track);
    addEventListener('keydown', windowKeys);
    const stopHold = installLongPress('[data-concept]', hold);
    const stopTips = hint.install('.dock');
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
      stopHold();
      stopTips();
      document.documentElement.removeEventListener('pointerleave', leave);
      clearTimeout(blinkTimer);
      cancelAnimationFrame(raf);
      up();
      dock.open = false;
      gfx.place = { ...gfx.place, visible: false };
    };
  });
</script>

<div class="probe" bind:this={probe} aria-hidden="true"></div>

{#if !composer.open}<div class="band" class:away={dock.open} data-frame="foot" aria-hidden="true" style:top="{bandTop}px"></div>{/if}

<div class="dock">
  <!-- The row and Misty make way while the menu is open; the games bead sits right of help. -->
  {#if !composer.open}
    {#if !isGuest()}
      <div class="corner" class:away={dock.open} style:left="{beads.games.x - BEAD / 2}px" style:top="{beads.games.y - BEAD / 2}px">
        <GlassBead
          label={t('games.label')}
          data-rim=""
          data-bead="games"
          data-menu-toggle=""
          pressed={dock.quick === 'games'}
          aria-expanded={dock.quick === 'games'}
          onclick={() => toggleQuick('games')}
          data-tip={t('dock.tip.games')}
          onpointerenter={tipOn}
          onpointerleave={tipOff}
          onpointerdown={() => hint.hide()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={GAMES_ICON} /></svg>
        </GlassBead>
      </div>
    {/if}
    {#each BEADS as b (b.id)}
      <div class="corner" class:away={dock.open} style:left="{beads[b.id].x - BEAD / 2}px" style:top="{beads[b.id].y - BEAD / 2}px">
        <GlassBead
          label={t(b.key)}
          data-rim=""
          data-bead={b.id}
          pressed={beadOn(b.id)}
          aria-pressed={beadOn(b.id)}
          onclick={() => bead(b.id)}
          data-tip={t(`dock.tip.${b.id}`)}
          onpointerenter={tipOn}
          onpointerleave={tipOff}
          onpointerdown={() => hint.hide()}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={b.icon} /></svg>
        </GlassBead>
      </div>
    {/each}
  {/if}

  <button
    class="drop"
    type="button"
    aria-label={t('dock.label')}
    style:visibility={covered ? 'hidden' : undefined}
    class:pulse={!dock.opened}
    class:away={dock.open}
    style:--rim={(radius * 2) / hit}
    style:width="{hit}px"
    style:height="{hit}px"
    style:transform="translate({x - hit / 2}px, {y - hit / 2}px)"
    onpointerdown={down}
    data-tip={t('dock.tip.new')}
    onpointerenter={tipOn}
    onpointerleave={(e) => {
      hint.leave(e);
      up();
    }}
    onpointerup={up}
    onpointercancel={up}
    data-menu-toggle=""
    aria-expanded={dock.quick === 'kinds'}
    onclick={() => toggleQuick('kinds')}
  >
    <MistySurface />
    {#if featureOn('faces')}
      <svg class="face" viewBox="-30 -30 60 60" aria-hidden="true">
        <defs>
          <radialGradient id="misty-cheek">
            <stop stop-color="#ff7891" stop-opacity=".5" />
            <stop offset="1" stop-color="#ff7891" stop-opacity="0" />
          </radialGradient>
        </defs>
        {#each [-1, 1] as side}
          <ellipse cx={side * 13} cy="3" rx="5.6" ry="3.1" fill="url(#misty-cheek)" />
        {/each}
        <g class="pupils" style:transform="translate({eyes.x}px, {eyes.y}px)">
          <g class="eyes" class:blink>
            {#each [-9, 9] as cx}
              <ellipse {cx} cy="-4" rx="3.2" ry="3.85" fill="currentColor" />
              <circle cx={cx - 0.9} cy="-5.35" r="1.05" fill="white" />
            {/each}
          </g>
        </g>
        <path class="mouth" d={mouthPath(dock.mood?.valence ?? 0.88)} transform="translate(0 2) scale(.8 1)" />
      </svg>
    {/if}
  </button>

  {#if dock.open && !composer.open}
    <MenuDrawer
      origin={menuOrigin()}
      onclose={closeMenu}
      onwhatnow={() => void openWhatNow()}
    />
  {/if}
</div>

{#if dock.quick && !composer.open}
  {#key dock.quick}
    <MistyMenu
      beads={dock.quick === 'games' ? gameBeads : kindBeads}
      label={t(dock.quick === 'games' ? 'games.label' : 'quick.label')}
      testid={dock.quick === 'games' ? 'games-menu' : 'misty-menu'}
      above={vh - (dockPoint(vw, vh, radius, safe).y - radius) + 12}
      onclose={closeQuick}
    />
  {/key}
{/if}

{#if finder.open && onHome}<FinderSheet above={vh - (dockPoint(vw, vh, radius, safe).y - radius) + 12} />{/if}

<HoverTip {hint} role="dock-tip" />

{#if boundaryUi.open}<BoundaryNow />{/if}

{#if whatNow}
  {#await import('./WhatNow.svelte') then { default: WhatNow }}
    <WhatNow concepts={whatNow.feelings.map((f) => f.conceptId)} entry={whatNow} onclose={() => (whatNow = null)} />
  {/await}
{/if}

{#if card}
  {#key card.id}
    <ConceptCard id={card.id} onchoose={card.choose && chooseFromCard} onclose={() => (card = null)} />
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
    background: var(--bar);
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
    color: var(--drop-ink);
    pointer-events: auto;
    touch-action: manipulation;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  /* Until the drop is first opened, a thin ring leaves his rim and only grows outward: "touch me". */
  .drop.pulse::before {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1.5px solid var(--glass-line-hover);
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
  .face {
    position: relative;
    width: 100%;
    height: 100%;
    pointer-events: none;
  }
  .face .mouth {
    fill: none;
    stroke-linecap: round;
    stroke: currentColor;
    stroke-width: 2.45;
  }
  .pupils {
    transition: transform var(--dur-fast) var(--ease-out);
  }
  .eyes {
    transform-box: fill-box;
    transform-origin: center;
    transition: transform 75ms ease-in-out;
  }
  .eyes.blink {
    transform: scaleY(0.12);
  }
  /* Holds one bead. */
  .corner {
    position: absolute;
  }
  /* While the menu is open Misty and the whole bottom row fade out. */
  .away {
    opacity: 0;
    pointer-events: none;
  }
  .band,
  .corner,
  .drop {
    transition: opacity var(--dur-base) var(--ease-out);
  }
  @media (prefers-reduced-motion: reduce) {
    .eyes.blink {
      transform: none;
    }
    .pupils {
      transition-duration: 0.01s !important;
      transition-delay: 0s !important;
    }
  }
</style>
