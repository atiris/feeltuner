<script lang="ts">
  import { onMount } from 'svelte';
  import { langSetting, t } from './i18n.svelte';
  import { currentStage, field, gfx } from './stage.svelte';
  import { readSafeInsets } from './dock-state.svelte';
  import { dockPoint, type Insets, type Point } from './dock-math';
  import ChoicePanel from './ChoicePanel.svelte';
  import { languageOptions, languageSummary, pickLanguage } from './language-choice';
  import { Arrival } from './misty-arrival';
  import { stepSpring, type SpringState } from '../gfx/spring';
  import { REDUCED_MOTION } from '../gfx/tiers';
  import { FAMILIES, familyLab } from '../gfx/color';

  /**
   * Misty on the welcome: he gathers from drops in the feelings' colours in the middle of the screen,
   * introduces himself, asks the language and, on Continue, glides down to the bottom centre,
   * his home. The drop itself is the stage's glass drop; this layer only holds his
   * hello card.
   */
  interface Props {
    /** He is introducing himself; otherwise he just sits at home while the welcome goes on. */
    asking: boolean;
    /** He has settled at home. */
    onhome: () => void;
  }
  let { asking, onhome }: Props = $props();

  /** A beat at home before the welcome moves on. */
  const SETTLE_MS = 450;

  let vw = $state(document.documentElement.clientWidth);
  let vh = $state(innerHeight);
  let safe = $state<Insets>(readSafeInsets());
  let here = $state(false);
  /** He has left the middle; going back to the welcome's start does not ask again. */
  let placed = $state(false);
  let languageOpen = $state(false);
  let x = $state(0);
  let y = $state(0);

  const radius = $derived(gfx.params.radius);
  const hit = $derived(Math.max(radius * 2.2, 48));
  const center = $derived({ x: vw / 2, y: vh / 2 });
  const rest = $derived(placed || !asking ? dockPoint(vw, vh, radius, safe) : center);

  const sx: SpringState = { x: 0, v: 0 };
  const sy: SpringState = { x: 0, v: 0 };
  let target: Point = { x: 0, y: 0 };
  let raf = 0;
  let lastFrame = 0;
  /** The place this layer last gave the stage, so it only hides a drop it showed itself. */
  let shown: typeof gfx.place | null = null;
  /** His glass drop is on the stage; until then the gathered clear pool stands in for him. */
  let dropOn = false;
  /** The arrival has gathered into its clear pool and waits for Continue. */
  let arrived = false;
  let pool: Arrival | null = null;

  const reduced = (): boolean => matchMedia(REDUCED_MOTION).matches;

  function publish(): void {
    x = sx.x;
    y = sy.x;
    gfx.place = { visible: dropOn, x, y };
    shown = gfx.place;
  }

  function frame(now: number): void {
    raf = 0;
    const dt = Math.min((now - lastFrame) / 1000, 0.05);
    lastFrame = now;
    const k = 120;
    const c = 2 * 0.5 * Math.sqrt(k);
    for (let i = 0; i < 4; i++) {
      stepSpring(sx, target.x, k, c, dt / 4);
      stepSpring(sy, target.y, k, c, dt / 4);
    }
    publish();
    if (Math.hypot(sx.x - target.x, sy.x - target.y) < 0.2 && Math.hypot(sx.v, sy.v) < 2) {
      sx.x = target.x;
      sy.x = target.y;
      sx.v = sy.v = 0;
      publish();
    } else {
      raf = requestAnimationFrame(frame);
    }
  }

  /** He appears where he rests, still: the end of the arrival, or at once on a still screen. */
  function appear(at: Point): void {
    sx.x = target.x = at.x;
    sy.x = target.y = at.y;
    sx.v = sy.v = 0;
    here = true;
    dropOn = true;
    publish();
  }

  // Resizes and going home: the springs carry him to rest.
  $effect(() => {
    target = rest;
    if (!here || raf) return;
    lastFrame = performance.now();
    raf = requestAnimationFrame(frame);
  });

  // The arrival waits for the render tier: the still tier and reduced motion skip it.
  $effect(() => {
    if (arrived || dropOn || gfx.tier === null) return;
    if (gfx.tier === 'static' || reduced() || !asking) {
      appear(rest);
      return;
    }
    const arrival = new Arrival(field, center);
    pool = arrival;
    arrival.start(vw, vh, radius, FAMILIES.map(familyLab), Math.floor(Math.random() * 2 ** 32));
    currentStage()?.touchField();
    let last = performance.now();
    let loop = requestAnimationFrame(function tick(now) {
      arrival.tick(Math.min((now - last) / 1000, 0.05));
      last = now;
      currentStage()?.touchField();
      if (arrival.gathered) {
        // The clear pool stays until Continue, so nothing swaps at the end of the gathering.
        arrived = true;
        sx.x = target.x = center.x;
        sy.x = target.y = center.y;
        here = true;
        return;
      }
      loop = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(loop);
      if (arrived) return;
      arrival.stop();
      pool = null;
      currentStage()?.touchField();
    };
  });

  /** Misty's own glow, in the vivid colour of a random feeling family. */
  function glow(): void {
    const [l, a, b] = familyLab(FAMILIES[Math.floor(Math.random() * FAMILIES.length)]!);
    currentStage()?.swirl(center.x, center.y, [Math.min(l + 0.06, 0.92), a * 1.5, b * 1.5]);
  }

  function goHome(): void {
    if (placed || !asking) return;
    if (pool) {
      pool.stop();
      pool = null;
      currentStage()?.touchField();
    }
    if (!dropOn) {
      dropOn = true;
      sx.x = center.x;
      sy.x = center.y;
      sx.v = sy.v = 0;
      publish();
      if (!reduced()) glow();
    }
    placed = true;
    window.setTimeout(onhome, reduced() ? 0 : SETTLE_MS);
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
      if (pool) {
        pool.stop();
        currentStage()?.touchField();
      }
      // The dock that follows the welcome places the drop itself.
      if (gfx.place === shown) gfx.place = { ...gfx.place, visible: false };
    };
  });
</script>

{#if asking && here && !placed}
  <div class="card" style:--y="{rest.y + radius + 18}px" id="misty-bubble" data-testid="misty-bubble">
    <p>{t('firstrun.misty.hello')}</p>
    <p class="ask" data-testid="misty-language-ask">{t('firstrun.misty.language')}</p>
    <div class="actions">
      <button type="button" class="btn change" data-testid="misty-language-change" aria-label={t('firstrun.misty.changeLabel')} onclick={() => (languageOpen = true)}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2.5" y="4" width="11" height="11" rx="2.5" />
          <rect x="10.5" y="9" width="11" height="11" rx="2.5" />
          <path d="M5.2 11.5 8 6.5l2.8 5M6.2 9.7h3.6" />
          <path d="M14.5 13.5h5M17 12.5v1M18.8 13.5c-.4 2-1.6 3.4-3.2 4.4M15.8 15c.8 1.3 2 2.2 3.4 2.8" />
        </svg>
        {t('firstrun.misty.change')}
      </button>
      <button type="button" class="btn" data-testid="misty-continue" onclick={goHome}>{t('firstrun.misty.go')}</button>
    </div>
  </div>
  <ChoicePanel raised label={t('settings.language')} searchLabel={t('settings.language.filter')} options={languageOptions()} value={[langSetting()]} onconfirm={pickLanguage} bind:open={languageOpen} />
{/if}

{#if here}
  <button
    class="misty"
    style:left="{x}px"
    style:top="{y}px"
    style:--hit="{hit}px"
    aria-label={t('misty.name')}
    aria-describedby={asking && !placed ? 'misty-bubble' : undefined}
    disabled
    data-testid="misty"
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
    cursor: pointer;
    z-index: 2;
  }
  .misty:disabled {
    pointer-events: none;
  }
  .misty:focus-visible {
    outline: 2px solid var(--c-calm);
    outline-offset: 4px;
  }
  .card {
    position: fixed;
    top: var(--y);
    left: 50%;
    transform: translateX(-50%);
    width: min(26rem, calc(100vw - 2rem));
    padding: 0.8rem 1rem;
    border-radius: 1.3rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: color-mix(in oklab, var(--ink-1) 70%, transparent);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.14),
      0 18px 40px -18px rgb(0 0 0 / 0.6);
    backdrop-filter: blur(14px);
    animation: show var(--dur-base) ease both;
  }
  .card p {
    margin: 0;
  }
  .card .ask {
    margin-top: 0.5rem;
    font-weight: 600;
  }
  .change {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
  }
  .change svg {
    width: 1.2rem;
    height: 1.2rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .actions {
    display: flex;
    justify-content: space-between;
    gap: 0.5rem;
    margin-top: 0.8rem;
  }
  @keyframes show {
    from {
      opacity: 0;
    }
  }
</style>
