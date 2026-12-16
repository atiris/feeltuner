<script lang="ts">
  import { onMount } from 'svelte';
  import { t } from './i18n.svelte';
  import { currentStage, field, gfx } from './stage.svelte';
  import { dock, readSafeInsets } from './dock-state.svelte';
  import { chooseSide } from './profile-state.svelte';
  import { clampToScreen, dockPoint, homeZone, type Insets, type Point, type Side } from './dock-math';
  import { Arrival } from './misty-arrival';
  import { stepSpring, type SpringState } from '../gfx/spring';
  import { REDUCED_MOTION } from '../gfx/tiers';

  /**
   * Misty on the welcome: he gathers from clear droplets in the middle of the screen,
   * introduces himself and asks to be dragged to a bottom corner, his home. The drop
   * itself is the stage's glass drop; this layer only holds his touch target and bubble.
   */
  interface Props {
    /** He is asking where to live; otherwise he just sits at home while the welcome goes on. */
    asking: boolean;
    /** He was let go in a home corner and settled there. */
    onhome: (side: Side) => void;
  }
  let { asking, onhome }: Props = $props();

  const SIDES: Side[] = ['left', 'right'];
  const DRAG_SLOP = 6;
  /** A beat in the new home before the welcome moves on. */
  const SETTLE_MS = 450;
  const desk = matchMedia('(hover: hover) and (pointer: fine)').matches;

  let vw = $state(document.documentElement.clientWidth);
  let vh = $state(innerHeight);
  let safe = $state<Insets>(readSafeInsets());
  let here = $state(false);
  /** He already has a home in this welcome; going back asks again from there. */
  let placed = $state(false);
  let dragging = $state(false);
  /** The corner he would settle in if let go now (drag or arrow keys). */
  let aim = $state<Side | null>(null);
  /** Bumped when he floats back to the middle, so the question pulses once. */
  let missed = $state(0);
  let settling = $state(false);
  let x = $state(0);
  let y = $state(0);

  const radius = $derived(gfx.params.radius);
  const hit = $derived(Math.max(radius * 2.2, 48));
  const center = $derived({ x: vw / 2, y: vh / 2 });
  const rest = $derived(placed || !asking ? dockPoint(dock.side, vw, vh, radius, safe) : center);
  const corners = $derived({
    left: dockPoint('left', vw, vh, radius, safe),
    right: dockPoint('right', vw, vh, radius, safe),
  });
  /** The bubble sits above where he rests: centered in the middle, toward the screen from a corner. */
  const bubbleAt = $derived(rest.x === center.x ? 'mid' : rest.x < center.x ? 'left' : 'right');

  const sx: SpringState = { x: 0, v: 0 };
  const sy: SpringState = { x: 0, v: 0 };
  let target: Point = { x: 0, y: 0 };
  let grab: Point = { x: 0, y: 0 };
  let press: Point | null = null;
  let raf = 0;
  let lastFrame = 0;
  /** The place this layer last gave the stage, so it only hides a drop it showed itself. */
  let shown: typeof gfx.place | null = null;

  const reduced = (): boolean => matchMedia(REDUCED_MOTION).matches;

  function publish(): void {
    x = sx.x;
    y = sy.x;
    gfx.place = { visible: true, x, y };
    shown = gfx.place;
  }

  function frame(now: number): void {
    raf = 0;
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const k = dragging ? 520 : 120;
    const c = 2 * (dragging ? 0.85 : 0.5) * Math.sqrt(k);
    for (let i = 0; i < 4; i++) {
      stepSpring(sx, target.x, k, c, dt / 4);
      stepSpring(sy, target.y, k, c, dt / 4);
    }
    publish();
    if (Math.hypot(sx.x - target.x, sy.x - target.y) < 0.2 && Math.hypot(sx.v, sy.v) < 2 && !dragging) {
      sx.x = target.x;
      sy.x = target.y;
      sx.v = sy.v = 0;
      publish();
    } else {
      raf = requestAnimationFrame(frame);
    }
  }

  function follow(to: Point): void {
    target = to;
    if (!here) return;
    if (!raf) {
      lastFrame = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  /** He appears where he rests, still: the end of the arrival, or at once on a still screen. */
  function appear(at: Point): void {
    sx.x = target.x = at.x;
    sy.x = target.y = at.y;
    sx.v = sy.v = 0;
    here = true;
    publish();
  }

  // Resizes, going back to the question and a new home: the springs carry him to rest.
  $effect(() => {
    if (!dragging && !settling) follow(rest);
  });

  // The arrival waits for the render tier: the still tier and reduced motion skip it.
  $effect(() => {
    if (here || gfx.tier === null) return;
    if (gfx.tier === 'static' || reduced() || !asking) {
      appear(rest);
      return;
    }
    const arrival = new Arrival(field, center);
    arrival.start(vw, vh, radius);
    currentStage()?.touchField();
    let last = performance.now();
    let loop = requestAnimationFrame(function tick(now) {
      arrival.tick(Math.min((now - last) / 1000, 0.05));
      last = now;
      if (arrival.gathered) {
        arrival.stop();
        currentStage()?.touchField();
        appear(center);
        return;
      }
      currentStage()?.touchField();
      loop = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(loop);
      arrival.stop();
      currentStage()?.touchField();
    };
  });

  function down(e: PointerEvent): void {
    if (e.button !== 0 || !asking || settling) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    grab = { x: e.clientX - sx.x, y: e.clientY - sy.x };
    press = { x: e.clientX, y: e.clientY };
  }

  function move(e: PointerEvent): void {
    if (!press) return;
    if (!dragging && Math.hypot(e.clientX - press.x, e.clientY - press.y) > DRAG_SLOP) dragging = true;
    if (!dragging) return;
    const to = clampToScreen({ x: e.clientX - grab.x, y: e.clientY - grab.y }, vw, vh, radius);
    aim = homeZone(to.x, to.y, vw, vh, radius);
    follow(to);
  }

  function up(): void {
    if (!press) return;
    press = null;
    if (!dragging) return;
    dragging = false;
    // Where the finger let go, not where the spring has carried him so far.
    settle(homeZone(target.x, target.y, vw, vh, radius));
  }

  /** Let go: in a corner zone that corner is his home, anywhere else he floats back to ask again. */
  function settle(side: Side | null): void {
    aim = null;
    if (!side) {
      missed += 1;
      follow(rest);
      return;
    }
    settling = true;
    placed = true;
    navigator.vibrate?.(10);
    void chooseSide(side);
    follow(dockPoint(side, vw, vh, radius, safe));
    window.setTimeout(
      () => {
        settling = false;
        onhome(side);
      },
      reduced() ? 0 : SETTLE_MS,
    );
  }

  function keys(e: KeyboardEvent): void {
    if (!asking || settling) return;
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      aim = e.key === 'ArrowLeft' ? 'left' : 'right';
      follow(corners[aim]);
    } else if ((e.key === 'Enter' || e.key === ' ') && aim) {
      e.preventDefault();
      settle(aim);
    }
  }

  onMount(() => {
    const resize = (): void => {
      vw = document.documentElement.clientWidth;
      vh = innerHeight;
      safe = readSafeInsets();
    };
    addEventListener('resize', resize);
    return () => {
      removeEventListener('resize', resize);
      cancelAnimationFrame(raf);
      // The dock that follows the welcome places the drop itself.
      if (gfx.place === shown) gfx.place = { ...gfx.place, visible: false };
    };
  });
</script>

{#if asking && here}
  {#each SIDES as side (side)}
    <span
      class="corner"
      class:aim={aim === side}
      style:left="{corners[side].x}px"
      style:top="{corners[side].y}px"
      style:--d="{radius * 2.6}px"
      data-testid="misty-corner-{side}"
      aria-hidden="true"
    ></span>
  {/each}

  {#key missed}
    <div
      class="bubble {bubbleAt}"
      class:away={dragging || settling}
      class:pulse={missed > 0}
      style:--x="{rest.x}px"
      style:--y="{rest.y - radius - 14}px"
      id="misty-bubble"
      data-testid="misty-bubble"
    >
      {#if !placed}<p>{t('firstrun.misty.hello')}</p>{/if}
      <p class="ask">{t(desk ? 'firstrun.misty.home.desk' : 'firstrun.misty.home')}</p>
      <p class="sr-only" id="misty-keys">{t('firstrun.misty.keys')}</p>
    </div>
  {/key}
{/if}

{#if here}
  <button
    class="misty"
    class:held={dragging}
    style:left="{x}px"
    style:top="{y}px"
    style:--hit="{hit}px"
    aria-label={t('misty.name')}
    aria-describedby={asking ? 'misty-bubble' : undefined}
    disabled={!asking}
    data-testid="misty"
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onkeydown={keys}
  ></button>
{/if}

<style>
  .misty {
    position: fixed;
    width: var(--hit);
    height: var(--hit);
    margin: calc(var(--hit) / -2) 0 0 calc(var(--hit) / -2);
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: transparent;
    touch-action: none;
    cursor: grab;
    z-index: 2;
  }
  .misty.held {
    cursor: grabbing;
  }
  .misty:disabled {
    pointer-events: none;
  }
  .misty:focus-visible {
    outline: 2px solid var(--c-calm);
    outline-offset: 4px;
  }
  /* Where he can live: two soft glows in the bottom corners. */
  .corner {
    position: fixed;
    width: var(--d);
    height: var(--d);
    margin: calc(var(--d) / -2) 0 0 calc(var(--d) / -2);
    border-radius: 50%;
    background: radial-gradient(circle, color-mix(in oklab, var(--c-calm) 34%, transparent), transparent 68%);
    opacity: 0.55;
    pointer-events: none;
    transition: opacity var(--dur-base) ease, transform var(--dur-base) ease;
  }
  .corner.aim {
    opacity: 1;
    transform: scale(1.15);
  }
  .bubble {
    position: fixed;
    top: var(--y);
    width: min(20rem, calc(100vw - 2rem));
    padding: 0.8rem 1rem;
    border-radius: 1.3rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: color-mix(in oklab, var(--ink-1) 70%, transparent);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.14),
      0 18px 40px -18px rgb(0 0 0 / 0.6);
    backdrop-filter: blur(14px);
    pointer-events: none;
    transition: opacity var(--dur-fast) ease;
    animation: show var(--dur-base) ease both;
  }
  .bubble.mid {
    left: var(--x);
    transform: translate(-50%, -100%);
  }
  .bubble.left {
    left: max(1rem, var(--safe-left));
    transform: translateY(-100%);
  }
  .bubble.right {
    right: max(1rem, var(--safe-right));
    transform: translateY(-100%);
  }
  .bubble.away {
    opacity: 0;
  }
  .bubble p {
    margin: 0;
  }
  .bubble p + p {
    margin-top: 0.5rem;
  }
  .ask {
    color: var(--text-dim);
  }
  .sr-only {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  @keyframes show {
    from {
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: no-preference) {
    .corner {
      animation: glow 2.4s ease-in-out infinite;
    }
    @keyframes glow {
      50% {
        opacity: 0.85;
      }
    }
    /* Let go in the middle: the question pulses once. */
    .pulse .ask {
      animation: nudge 0.6s ease-in-out;
    }
    @keyframes nudge {
      40% {
        transform: scale(1.04);
        color: var(--text);
      }
    }
  }
</style>
