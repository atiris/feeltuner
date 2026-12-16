<script lang="ts">
  import { onMount } from 'svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { currentStage, field, gfx, setTierSetting } from './stage.svelte';
  import { TIER_SETTINGS, type TierSetting } from '../gfx/tiers';
  import type { DropParams } from '../gfx/drop-params';
  import { FAMILIES, familyLab, type Family } from '../gfx/color';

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
  let pools = $state(0);
  let copied = $state(false);
  let family = $state<Family>('calm');
  let panel: HTMLElement | undefined = $state();
  let hint: HTMLElement | undefined = $state();
  /** The pool a finger or mouse is dragging. */
  let dragging: number | null = null;

  /** The free space between the hint and the control sheet (beside it on desktop). */
  function freeArea(): { left: number; right: number; top: number; bottom: number } {
    const w = innerWidth;
    const wide = w >= 900;
    return {
      left: 0,
      right: wide ? w - 340 : w,
      top: hint?.getBoundingClientRect().bottom ?? 0,
      bottom: wide ? innerHeight : innerHeight - (panel?.offsetHeight ?? 0),
    };
  }

  /** Drop sits in the middle of the free space. */
  function placeDrop(): void {
    const a = freeArea();
    gfx.place = {
      visible: true,
      x: (a.left + a.right) / 2,
      y: Math.max((a.top + a.bottom) / 2, a.top + gfx.params.radius),
    };
  }

  /** A spot in the free space as fractions of it. */
  function spot(fx: number, fy: number): [number, number] {
    const a = freeArea();
    return [a.left + (a.right - a.left) * fx, a.top + (a.bottom - a.top) * fy];
  }

  function addPool(f: Family, fx: number, fy: number, r = 42): void {
    field.add(...spot(fx, fy), r, familyLab(f));
    fieldChanged();
  }

  function fieldChanged(): void {
    pools = field.pools.length;
    currentStage()?.touchField();
  }

  let added = 0;
  function addChosen(): void {
    // Walk a few spots around the drop so new pools do not stack up.
    const spots = [
      [0.5, 0.18],
      [0.2, 0.5],
      [0.8, 0.5],
      [0.5, 0.85],
    ] as const;
    const [fx, fy] = spots[added++ % spots.length]!;
    addPool(family, fx, fy, 34);
  }

  function mergeTwo(): void {
    const list = field.pools;
    let best: [number, number] | null = null;
    let bestD = Infinity;
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        const d = Math.hypot(list[i]!.x - list[j]!.x, list[i]!.y - list[j]!.y) - list[i]!.r - list[j]!.r;
        if (d < bestD) [best, bestD] = [[list[i]!.id, list[j]!.id], d];
      }
    }
    if (best) field.join(...best);
    fieldChanged();
  }

  const largest = () => field.pools.reduce<(typeof field.balls)[number] | null>((m, b) => (!m || b.r > m.r ? b : m), null);

  function splitLargest(): void {
    const b = largest();
    if (b) field.split(b.id, 3);
    fieldChanged();
  }

  function swirl(): void {
    const b = largest();
    const [x, y] = b ? [b.x, b.y] : spot(0.5, 0.5);
    currentStage()?.swirl(x, y);
  }

  function clearField(): void {
    field.clear();
    fieldChanged();
  }

  const ignore = (e: Event): boolean =>
    e.target instanceof Element && !!e.target.closest('a, button, input, select, summary, .panel');

  function onDown(e: PointerEvent): void {
    if (ignore(e)) return;
    const stage = currentStage();
    if (!stage) return;
    e.preventDefault();
    if (stage.pressAt(e.clientX, e.clientY)) return;
    const pool = field.hit(e.clientX, e.clientY);
    if (pool) {
      dragging = pool.id;
      field.grab(pool.id, e.clientX, e.clientY);
      fieldChanged();
    } else {
      stage.spill(e.clientX, e.clientY);
    }
  }
  function onUp(): void {
    currentStage()?.release();
    if (dragging === null) return;
    field.release(dragging);
    dragging = null;
    fieldChanged();
  }
  function onMove(e: PointerEvent): void {
    currentStage()?.pointerMove(e.clientX, e.clientY, e.pointerType === 'mouse');
    if (dragging === null) return;
    field.drag(dragging, e.clientX, e.clientY);
    fieldChanged();
  }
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
    if (!field.balls.length) {
      addPool('calm', 0.2, 0.22, 46);
      addPool('approach', 0.8, 0.28);
      addPool('connection', 0.25, 0.8, 38);
      addPool('loss', 0.78, 0.78, 40);
    }
    pools = field.pools.length;
    const timer = setInterval(() => {
      fps = currentStage()?.fps() ?? 0;
      pools = field.pools.length;
    }, 500);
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
      // The playground's pools belong to the lab only.
      field.clear();
      currentStage()?.touchField();
    };
  });

  $effect(() => {
    void gfx.params.radius;
    placeDrop();
  });
</script>

<p class="hint" bind:this={hint}>{t('lab.hint')}</p>

<section class="panel" bind:this={panel} aria-label={t('lab.panel')}>
  <details open>
    <summary>
      <span>{t('lab.field')}</span>
      <span class="fps" data-testid="fps">{gfx.tier ? t(`lab.tier.${gfx.tier}`) : '…'} · {fps} {t('lab.fps')}</span>
    </summary>

    <label class="row">
      <span>{t('lab.tier')}</span>
      <select
        data-testid="tier"
        value={gfx.setting}
        onchange={(e) => setTierSetting(e.currentTarget.value as TierSetting)}
      >
        {#each TIER_SETTINGS as s (s)}
          <option value={s}>{t(`lab.tier.${s}`)}</option>
        {/each}
      </select>
    </label>

    <label class="row">
      <span>{t('lab.family')}</span>
      <select data-testid="family" bind:value={family}>
        {#each FAMILIES as f (f)}
          <option value={f}>{t(`family.${f}.name`)}</option>
        {/each}
      </select>
    </label>

    <div class="actions">
      <button type="button" onclick={addChosen}>{t('lab.addPool')}</button>
      <button type="button" onclick={mergeTwo}>{t('lab.merge')}</button>
      <button type="button" onclick={splitLargest}>{t('lab.split')}</button>
      <button type="button" onclick={swirl}>{t('lab.swirl')}</button>
      <button type="button" onclick={clearField}>{t('lab.clear')}</button>
      <span class="count" data-testid="pools">{t('lab.poolCount')}: {pools}</span>
    </div>
  </details>

  <details>
    <summary>{t('lab.controls')}</summary>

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
    min-height: 44px;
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
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding-bottom: 0.25rem;
  }
  .actions button {
    width: auto;
    margin-top: 0;
    padding: 0 0.9rem;
  }
  .count {
    margin-left: auto;
    font-size: var(--fs-0);
    color: var(--text-dim);
    font-variant-numeric: tabular-nums;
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
