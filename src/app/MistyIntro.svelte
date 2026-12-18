<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { langSetting, t } from './i18n.svelte';
  import { currentStage, field, gfx } from './stage.svelte';
  import { readSafeInsets } from './dock-state.svelte';
  import { dockPoint, type Insets } from './dock-math';
  import ChoicePanel from './ChoicePanel.svelte';
  import GlassBead from './GlassBead.svelte';
  import { languageOptions, languageSummary, pickLanguage } from './language-choice';
  import { Arrival } from './misty-arrival';
  import MistySurface, { pigments } from './MistySurface.svelte';
  import { REDUCED_MOTION } from '../gfx/tiers';
  import { FAMILIES, familyLab } from '../gfx/color';

  /**
   * Misty on the welcome: he gathers from drops in the feelings' colours in the middle of the screen,
   * introduces himself, asks the language and, on Continue, glides down to the bottom centre,
   * his home. The same glass surface continues in Dock.
   */
  interface Props {
    /** He is introducing himself; otherwise he just sits at home while the welcome goes on. */
    asking: boolean;
    /** He has settled at home. */
    onhome: () => void;
  }
  let { asking, onhome }: Props = $props();

  const DESCENT_MS = 520;

  let vw = $state(document.documentElement.clientWidth);
  let vh = $state(innerHeight);
  let safe = $state<Insets>(readSafeInsets());
  let here = $state(false);
  /** He has left the middle; going back to the welcome's start does not ask again. */
  let placed = $state(false);
  let languageOpen = $state(false);
  let travel = $state(0);
  let glass = $state(0);
  let descent = 0;

  const radius = $derived(gfx.params.radius);
  const hit = $derived(Math.max(radius * 2.2, 48));
  const center = $derived({ x: vw / 2, y: vh / 2 });
  const home = $derived(dockPoint(vw, vh, radius, safe));
  const progress = $derived(asking ? travel : 1);
  const x = $derived(center.x + (home.x - center.x) * progress);
  const y = $derived(center.y + (home.y - center.y) * progress);
  // The initial performance probe may switch high to low during the gathering.
  const ready = $derived(gfx.tier !== null);
  const reduced = $derived(gfx.tier === 'static' || matchMedia(REDUCED_MOTION).matches);

  // Resize changes the endpoints, never the progress of the descent.
  let shown: typeof gfx.place | undefined;
  $effect(() => {
    if (!here && (!ready || reduced)) return;
    gfx.place = { visible: true, x, y, pigments, forming: here ? undefined : glass };
    shown = untrack(() => gfx.place);
  });

  $effect(() => {
    if (here || !ready) return;
    if (reduced || !asking) {
      here = true;
      return;
    }
    const destination = untrack(() => ({ ...center }));
    const arrival = new Arrival(field, destination);
    untrack(() => arrival.start(vw, vh, radius, FAMILIES.map(familyLab), Math.floor(Math.random() * 2 ** 32)));
    currentStage()?.touchField();
    let last = performance.now();
    let loop = requestAnimationFrame(function tick(now) {
      Object.assign(destination, center);
      arrival.tick(Math.min((now - last) / 1000, 0.05));
      last = now;
      currentStage()?.touchField();
      glass = arrival.glass;
      if (glass === 1) here = true;
      else loop = requestAnimationFrame(tick);
    });
    return () => {
      cancelAnimationFrame(loop);
      arrival.stop();
      currentStage()?.touchField();
    };
  });

  function goHome(): void {
    if (placed || !asking) return;
    placed = true;
    if (reduced) {
      travel = 1;
      onhome();
      return;
    }
    const start = performance.now();
    descent = requestAnimationFrame(function slide(now) {
      const t = Math.max(0, Math.min(1, (now - start) / DESCENT_MS));
      travel = t * t * (3 - 2 * t);
      if (t < 1) descent = requestAnimationFrame(slide);
      else onhome();
    });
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
      cancelAnimationFrame(descent);
      // The dock that follows the welcome places the drop itself.
      if (gfx.place === shown) gfx.place = { ...gfx.place, visible: false };
    };
  });
</script>

{#if asking && here && !placed}
  <div class="card" style:--y="{center.y + radius + 18}px" id="misty-bubble" data-testid="misty-bubble">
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
  ><MistySurface /></button>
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
