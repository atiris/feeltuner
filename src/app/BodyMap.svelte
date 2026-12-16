<script lang="ts">
  import {
    BODY_SENSATIONS,
    KID_SENSATIONS,
    withMark,
    withoutMark,
    type BodyMark,
    type BodyRegion,
    type BodySensation,
  } from '../domain/body';
  import { KID_EYES, KID_OUTLINE, VIEW_H, VIEW_W, regionFill, shapesOf, sideOf, type Side } from './body-figure';
  import { t, type MessageKey } from './i18n.svelte';

  /**
   * Two taps: a region, then how it feels there. Tapping a marked region removes its
   * mark. Swipe sideways (or the button) to turn the figure around.
   */
  interface Props {
    marks: readonly BodyMark[];
    /** Hue of the current feeling, the color the regions fill with. */
    hue: number;
    kid?: boolean;
    onchange: (marks: BodyMark[]) => void;
  }
  let { marks, hue, kid = false, onchange }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
  /** Ring radii around the tap point (wider than tall: chips are wide), and the room a chip needs beside it. */
  const RX = 124;
  const RY = 110;
  const CHIP_W = 44;
  const CHIP_H = 22;
  const SWIPE = 48;

  const sensations: readonly BodySensation[] = $derived(kid ? KID_SENSATIONS : BODY_SENSATIONS);
  let side = $state<Side>('front');
  let picking = $state<{ region: BodyRegion; x: number; y: number } | null>(null);
  let width = $state(0);
  let height = $state(0);
  let wrap: HTMLElement | undefined = $state();
  let swipe: { x: number; y: number; done: boolean } | null = null;

  const markOf = (region: BodyRegion): BodyMark | undefined => marks.find((m) => m.region === region);
  const regionName = (region: BodyRegion): string => msg(`bodymap.region.${region}`);
  const sensationName = (s: BodySensation): string => msg(`bodymap.sensation.${s}`);
  const regionLabel = (region: BodyRegion): string => {
    const mark = markOf(region);
    return mark ? `${regionName(region)}: ${sensationName(mark.sensation)}` : regionName(region);
  };

  /** Chip centers on a ring around the tap point, the ring moved just enough to stay inside the map. */
  const ring = $derived.by(() => {
    if (!picking) return [];
    const clamp = (v: number, lo: number, hi: number) => (lo > hi ? (lo + hi) / 2 : Math.min(hi, Math.max(lo, v)));
    const cx = clamp(picking.x, RX + CHIP_W, width - RX - CHIP_W);
    const cy = clamp(picking.y, RY + CHIP_H, height - RY - CHIP_H);
    return sensations.map((s, i) => {
      const a = -Math.PI / 2 + (i / sensations.length) * Math.PI * 2;
      return { s, x: cx + RX * Math.cos(a), y: cy + RY * Math.sin(a) };
    });
  });

  function tapRegion(region: BodyRegion, el: Element, e?: MouseEvent): void {
    if (swipe?.done) return;
    if (markOf(region)) {
      picking = null;
      onchange(withoutMark(marks, region));
      return;
    }
    const box = wrap!.getBoundingClientRect();
    // A keyboard press has no pointer position: open around the region's center.
    const r = el.getBoundingClientRect();
    const x = e && e.detail > 0 ? e.clientX : r.left + r.width / 2;
    const y = e && e.detail > 0 ? e.clientY : r.top + r.height / 2;
    picking = { region, x: x - box.left, y: y - box.top };
  }

  function pick(s: BodySensation): void {
    if (!picking) return;
    onchange(withMark(marks, picking.region, s));
    picking = null;
  }

  function flip(): void {
    picking = null;
    side = side === 'front' ? 'back' : 'front';
  }

  function keyRegion(e: KeyboardEvent, region: BodyRegion): void {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    tapRegion(region, e.currentTarget as Element);
  }

  function down(e: PointerEvent): void {
    swipe = { x: e.clientX, y: e.clientY, done: false };
  }

  function up(e: PointerEvent): void {
    if (!swipe) return;
    const dx = e.clientX - swipe.x;
    if (Math.abs(dx) > SWIPE && Math.abs(dx) > 2 * Math.abs(e.clientY - swipe.y)) {
      swipe.done = true;
      flip();
    }
    // The click that follows a swipe must not mark the region it ended on.
    setTimeout(() => (swipe = null));
  }

  const shown = $derived(marks.filter((m) => sideOf(kid, m.region) === side || m.region === 'whole'));
  const hidden = $derived(marks.length - shown.length);
</script>

<div class="map" data-testid="body-map">
  <div
    class="stage"
    bind:this={wrap}
    bind:clientWidth={width}
    bind:clientHeight={height}
    onpointerdown={down}
    onpointerup={up}
    role="group"
    aria-label={`${t('bodymap.title')}, ${t(side === 'front' ? 'bodymap.front' : 'bodymap.back')}`}
  >
    <svg viewBox="0 0 {VIEW_W} {VIEW_H}" class="figure" class:kid>
      {#if markOf('whole')}
        <ellipse cx="100" cy="200" rx="96" ry="196" class="halo" style:fill={regionFill(hue, 0.5)} />
      {/if}
      {#if kid}<path d={KID_OUTLINE} class="outline" />{/if}
      {#each shapesOf(kid, side) as s (s.region)}
        {@const mark = markOf(s.region)}
        <path
          d={s.d}
          class="part"
          class:marked={mark}
          class:open={picking?.region === s.region}
          style:fill={mark || picking?.region === s.region ? regionFill(hue) : undefined}
          role="button"
          tabindex="0"
          aria-label={regionLabel(s.region)}
          aria-pressed={!!mark}
          data-region={s.region}
          onclick={(e) => tapRegion(s.region, e.currentTarget, e)}
          onkeydown={(e) => keyRegion(e, s.region)}
        />
      {/each}
      {#if kid}
        {#each KID_EYES as [x, y] (x)}<circle cx={x} cy={y} r="5" class="eye" />{/each}
      {/if}
    </svg>

    {#if picking}
      {@const p = picking}
      <button type="button" class="scrim" aria-label={t('bodymap.cancel')} onclick={() => (picking = null)}></button>
      <span class="drop" style:left="{p.x}px" style:top="{p.y}px" style:background={regionFill(hue)}></span>
      <div class="ring" role="group" aria-label={t('bodymap.how').replace('{region}', regionName(p.region))}>
        {#each ring as c, i (c.s)}
          <button
            type="button"
            class="sense"
            style:left="{c.x}px"
            style:top="{c.y}px"
            style:--i={i}
            data-sensation={c.s}
            onclick={() => pick(c.s)}
          >
            {sensationName(c.s)}
          </button>
        {/each}
      </div>
    {/if}
  </div>

  <div class="row">
    <button type="button" class="chip" onclick={flip} data-testid="body-flip">
      {t(side === 'front' ? 'bodymap.showBack' : 'bodymap.showFront')}
    </button>
    <button
      type="button"
      class="chip"
      aria-pressed={!!markOf('whole')}
      onclick={(e) => tapRegion('whole', e.currentTarget, e)}
      data-region="whole"
    >
      {regionLabel('whole')}
    </button>
  </div>

  {#if marks.length}
    <ul class="marks" aria-label={t('bodymap.marks')}>
      {#each shown as m (m.region)}
        <li>
          <button
            type="button"
            class="chip mark"
            style:--fill={regionFill(hue)}
            aria-label={`${t('bodymap.remove')}: ${regionLabel(m.region)}`}
            onclick={() => onchange(withoutMark(marks, m.region))}
          >
            {regionLabel(m.region)} <span aria-hidden="true">×</span>
          </button>
        </li>
      {/each}
      {#if hidden > 0}
        <li class="more">{t(side === 'front' ? 'bodymap.moreBack' : 'bodymap.moreFront').replace('{n}', String(hidden))}</li>
      {/if}
    </ul>
  {:else}
    <p class="hint">{t(kid ? 'bodymap.hint.kid' : 'bodymap.hint')}</p>
  {/if}
</div>

<style>
  .map {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .stage {
    position: relative;
    display: grid;
    place-items: center;
    min-height: 22rem;
    touch-action: pan-y;
    user-select: none;
  }
  .figure {
    width: auto;
    height: min(22rem, 52dvh);
    overflow: visible;
  }
  .outline {
    fill: rgb(255 255 255 / 0.07);
    stroke: rgb(255 255 255 / 0.4);
    stroke-width: 2;
    filter: drop-shadow(0 0 8px rgb(170 210 255 / 0.4));
  }
  .part {
    fill: rgb(255 255 255 / 0.09);
    stroke: rgb(255 255 255 / 0.4);
    stroke-width: 1.5;
    cursor: pointer;
    transition:
      fill var(--dur-base) var(--ease-out),
      stroke var(--dur-fast);
  }
  .part:hover {
    stroke: rgb(255 255 255 / 0.55);
  }
  .part:focus-visible {
    outline: none;
    stroke: var(--text);
    stroke-width: 3;
  }
  .part.marked,
  .part.open {
    stroke: rgb(255 255 255 / 0.6);
  }
  .halo {
    opacity: 0.7;
  }
  .eye {
    fill: var(--ink-0);
    pointer-events: none;
  }
  .scrim {
    position: absolute;
    inset: 0;
    padding: 0;
    border: 0;
    background: rgb(0 0 0 / 0.18);
    cursor: default;
  }
  .drop {
    position: absolute;
    width: 3.2rem;
    height: 3.2rem;
    margin: -1.6rem 0 0 -1.6rem;
    border-radius: 50%;
    pointer-events: none;
    filter: blur(1px);
    animation: spread var(--dur-pour) var(--ease-spring-soft) both;
  }
  .ring {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .sense {
    position: absolute;
    translate: -50% -50%;
    min-height: 2.75rem;
    min-width: 2.75rem;
    padding: 0.35rem 0.7rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: color-mix(in oklch, var(--ink-1) 88%, transparent);
    backdrop-filter: blur(6px);
    cursor: pointer;
    pointer-events: auto;
    white-space: nowrap;
    animation: pop var(--dur-base) var(--ease-spring) both;
    animation-delay: calc(var(--i) * 18ms);
  }
  .sense:hover,
  .sense:focus-visible {
    border-color: var(--text);
  }
  .row,
  .marks {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.4rem;
  }
  .marks {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  .chip {
    min-height: 2.75rem;
    padding: 0.4rem 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
    cursor: pointer;
  }
  .chip[aria-pressed='true'] {
    border-color: rgb(255 255 255 / 0.55);
    background: rgb(255 255 255 / 0.14);
  }
  .chip.mark {
    background: var(--fill);
    color: var(--ink-0);
    border-color: transparent;
  }
  .more,
  .hint {
    margin: 0;
    align-self: center;
    font-size: var(--fs-0);
    color: var(--text-dim);
    text-align: center;
  }
  @keyframes spread {
    from {
      scale: 0.1;
      opacity: 0.2;
    }
  }
  @keyframes pop {
    from {
      scale: 0.4;
      opacity: 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .drop,
    .sense {
      animation: none;
    }
  }
</style>
