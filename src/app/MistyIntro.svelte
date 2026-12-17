<script lang="ts">
  import { onMount } from 'svelte';
  import { langSetting, t } from './i18n.svelte';
  import { currentStage, field, gfx } from './stage.svelte';
  import { readSafeInsets } from './dock-state.svelte';
  import { dockPoint, type Insets, type Point } from './dock-math';
  import ChoicePanel from './ChoicePanel.svelte';
  import GlassBead from './GlassBead.svelte';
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
      <span class="change">
        <GlassBead label={t('firstrun.misty.changeLabel')} data-testid="misty-language-change" onclick={() => (languageOpen = true)}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M12.87 15.07l-2.54-2.51.03-.03c1.74-1.94 2.98-4.17 3.71-6.53H17V4h-7V2H8v2H1v1.99h11.17C11.5 7.92 10.44 9.75 9 11.35 8.07 10.32 7.3 9.19 6.69 8h-2c.73 1.63 1.73 3.17 2.98 4.56l-5.09 5.02L4 19l5-5 3.11 3.11.76-2.04zM18.5 10h-2L12 22h2l1.12-3h4.75L21 22h2l-4.5-12zm-2.62 7l1.62-4.33L19.12 17h-3.24z" />
          </svg>
        </GlassBead>
      </span>
      <button type="button" class="btn primary" data-testid="misty-continue" onclick={goHome}>{t('firstrun.misty.go')}</button>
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
  /* The glyph is a solid shape that fills most of the round bead. */
  .change :global(svg) {
    width: 30px;
    height: 30px;
    fill: currentColor;
    stroke: none;
  }
  .actions .btn {
    white-space: nowrap;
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
