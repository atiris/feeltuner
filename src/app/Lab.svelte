<script lang="ts">
  import { onMount } from 'svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentStage, gfx, setTierSetting } from './stage.svelte';
  import { TIER_SETTINGS, type TierSetting } from '../gfx/tiers';
  import type { DropParams } from '../gfx/drop-params';

  type NumericParam = keyof DropParams;
  const sliders: { key: NumericParam; label: MessageKey; min: number; max: number; step: number }[] = [
    { key: 'radius', label: 'lab.size', min: 24, max: 140, step: 1 },
    { key: 'tintHue', label: 'lab.tintHue', min: 0, max: 360, step: 1 },
    { key: 'tintAmount', label: 'lab.tintAmount', min: 0, max: 1, step: 0.01 },
    { key: 'refraction', label: 'lab.refraction', min: 0, max: 4, step: 0.05 },
    { key: 'wobble', label: 'lab.wobble', min: 0, max: 1, step: 0.01 },
    { key: 'arousal', label: 'lab.arousal', min: 0, max: 1, step: 0.01 },
    { key: 'flatten', label: 'lab.flatten', min: 0, max: 0.4, step: 0.01 },
  ];

  let fps = $state(0);
  let copied = $state(false);
  let panel: HTMLElement | undefined = $state();
  let hint: HTMLElement | undefined = $state();

  /** Drop sits in the free space between the hint and the control sheet (beside it on desktop). */
  function placeDrop(): void {
    const w = innerWidth;
    const h = innerHeight;
    const wide = w >= 900;
    const top = hint?.getBoundingClientRect().bottom ?? 0;
    const bottom = wide ? h : h - (panel?.offsetHeight ?? 0);
    gfx.place = { visible: true, x: wide ? (w - 340) / 2 : w / 2, y: Math.max((top + bottom) / 2, top + gfx.params.radius) };
  }

  const ignore = (e: Event): boolean =>
    e.target instanceof Element && !!e.target.closest('a, button, input, select, summary, .panel');

  function onDown(e: PointerEvent): void {
    if (ignore(e)) return;
    if (currentStage()?.pressAt(e.clientX, e.clientY)) e.preventDefault();
  }
  const onUp = (): void => currentStage()?.release();
  const onMove = (e: PointerEvent): void =>
    currentStage()?.pointerMove(e.clientX, e.clientY, e.pointerType === 'mouse');
  const onLeave = (): void => currentStage()?.pointerLeave();

  async function copyValues(): Promise<void> {
    const text = JSON.stringify($state.snapshot(gfx.params), null, 2);
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      setTimeout(() => (copied = false), 1500);
    } catch {
      console.info(text);
    }
  }

  onMount(() => {
    placeDrop();
    const timer = setInterval(() => (fps = currentStage()?.fps() ?? 0), 500);
    const resize = new ResizeObserver(placeDrop);
    if (panel) resize.observe(panel);
    addEventListener('resize', placeDrop);
    addEventListener('pointerdown', onDown);
    addEventListener('pointerup', onUp);
    addEventListener('pointercancel', onUp);
    addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', onLeave);
    return () => {
      clearInterval(timer);
      resize.disconnect();
      removeEventListener('resize', placeDrop);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onUp);
      removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', onLeave);
      gfx.place = { ...gfx.place, visible: false };
    };
  });

  $effect(() => {
    void gfx.params.radius;
    placeDrop();
  });
</script>

<p class="hint" bind:this={hint}>{t('lab.hint')}</p>

<section class="panel" bind:this={panel} aria-label={t('lab.controls')}>
  <details open>
    <summary>
      <span>{t('lab.controls')}</span>
      <span class="fps" data-testid="fps">{gfx.tier ?? '…'} · {fps} {t('lab.fps')}</span>
    </summary>

    <label class="row">
      <span>{t('lab.tier')}</span>
      <select
        value={gfx.setting}
        onchange={(e) => setTierSetting(e.currentTarget.value as TierSetting)}
      >
        {#each TIER_SETTINGS as s (s)}
          <option value={s}>{t(`lab.tier.${s}`)}</option>
        {/each}
      </select>
    </label>

    {#each sliders as s (s.key)}
      <label class="row">
        <span>{t(s.label)}</span>
        <input type="range" min={s.min} max={s.max} step={s.step} bind:value={gfx.params[s.key]} />
        <output>{gfx.params[s.key]}</output>
      </label>
    {/each}

    <button type="button" onclick={copyValues}>{copied ? t('lab.copied') : t('lab.copy')}</button>
  </details>
</section>

<style>
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  :global(html:has(main[data-route='lab'])) {
    touch-action: none;
  }
  .panel {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    max-height: 40dvh;
    overflow-y: auto;
    touch-action: pan-y;
    padding: 0.5rem var(--space) calc(0.75rem + var(--safe-bottom));
    background: color-mix(in oklch, var(--ink-1) 82%, transparent);
    backdrop-filter: blur(14px);
    border-top: 1px solid color-mix(in oklch, var(--text) 10%, transparent);
    border-radius: 1.25rem 1.25rem 0 0;
    z-index: 2;
  }
  @media (min-width: 900px) {
    .panel {
      left: auto;
      top: 1rem;
      right: 1rem;
      bottom: auto;
      width: 320px;
      max-height: calc(100dvh - 2rem);
      border: 1px solid color-mix(in oklch, var(--text) 10%, transparent);
      border-radius: 1.25rem;
    }
  }
  summary {
    display: flex;
    justify-content: space-between;
    align-items: center;
    min-height: 44px;
    cursor: pointer;
    font-weight: 600;
  }
  .fps {
    font-weight: 400;
    font-size: var(--fs-0);
    color: var(--text-dim);
    font-variant-numeric: tabular-nums;
  }
  .row {
    display: grid;
    grid-template-columns: 8.5rem 1fr 3rem;
    align-items: center;
    gap: 0.5rem;
    min-height: 44px;
    font-size: var(--fs-0);
  }
  .row select {
    grid-column: 2 / 4;
    min-height: 36px;
    background: var(--ink-2);
    color: var(--text);
    border: 1px solid color-mix(in oklch, var(--text) 15%, transparent);
    border-radius: 0.5rem;
  }
  input[type='range'] {
    width: 100%;
    accent-color: var(--c-calm);
  }
  output {
    text-align: right;
    font-variant-numeric: tabular-nums;
    color: var(--text-dim);
  }
  button {
    margin-top: 0.5rem;
    min-height: 44px;
    width: 100%;
    background: var(--ink-2);
    color: var(--text);
    border: 1px solid color-mix(in oklch, var(--text) 15%, transparent);
    border-radius: 0.75rem;
    font: inherit;
  }
</style>
