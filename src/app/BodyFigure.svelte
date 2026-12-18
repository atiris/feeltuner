<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { BodyRegion } from '../domain/body';
  import { BACK_LINES, KID_EYES, KID_MOUTH, VIEW_H, VIEW_W, outlineOf, regionFill, shapesOf, type Side } from './body-figure';

  /**
   * The figure as frosted glass: a translucent body with a fine bright rim and a faint
   * inner shadow; regions glow softly in the feeling's color with a bright inner edge, kept inside the body.
   * Still on its own (the journal thumbnail, the stats heat figure); the body map lays
   * its tap targets over it as `children`.
   */
  interface Props {
    side: Side;
    /** How full each region looks, 0..1; missing regions stay clear. */
    fills: Partial<Record<BodyRegion, number>>;
    hue: number;
    /** Pixels, or a CSS length the width follows. */
    height: number | string;
    kid?: boolean;
    children?: Snippet;
  }
  let { side, fills, hue, height, kid = false, children }: Props = $props();

  const uid = $props.id();
  const outline = $derived(outlineOf(kid));
  const whole = $derived(fills.whole ?? 0);
  const lit = $derived(shapesOf(kid, side).filter((s) => fills[s.region]));
</script>

<svg
  viewBox="0 0 {VIEW_W} {VIEW_H}"
  width={typeof height === 'number' ? (height * VIEW_W) / VIEW_H : undefined}
  height={typeof height === 'number' ? height : undefined}
  style:height={typeof height === 'string' ? height : undefined}
  style:width={typeof height === 'string' ? 'auto' : undefined}
  aria-hidden={children ? undefined : 'true'}
>
  <defs>
    <linearGradient id="{uid}-glass" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.36" />
      <stop offset="0.5" stop-color="#fff" stop-opacity="0.17" />
      <stop offset="1" stop-color="#fff" stop-opacity="0.1" />
    </linearGradient>
    <radialGradient id="{uid}-sheen" cx="0.36" cy="0.16" r="0.42">
      <stop offset="0" stop-color="#fff" stop-opacity="0.3" />
      <stop offset="1" stop-color="#fff" stop-opacity="0" />
    </radialGradient>
    <clipPath id="{uid}-body"><path d={outline} /></clipPath>
    <filter id="{uid}-soft" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4" />
    </filter>
    <filter id="{uid}-glow" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="5" />
    </filter>
    <filter id="{uid}-edge" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="erode" radius="2" result="inside" />
      <feComposite in="SourceAlpha" in2="inside" operator="out" result="ring" />
      <feGaussianBlur in="ring" stdDeviation="0.7" result="soft" />
      <feFlood flood-color="#e4ffff" result="light" />
      <feComposite in="light" in2="soft" operator="in" result="outline" />
      <feMerge><feMergeNode in="SourceGraphic" /><feMergeNode in="outline" /></feMerge>
    </filter>
  </defs>

  {#if whole > 0}
    <ellipse cx="100" cy="200" rx="92" ry="192" fill={regionFill(hue, whole * 0.5)} filter="url(#{uid}-glow)" />
  {/if}
  <path d={outline} class="shade" transform="translate(0 4)" filter="url(#{uid}-soft)" />
  <path d={outline} fill="url(#{uid}-glass)" />
  <path d={outline} fill="url(#{uid}-sheen)" />
  <g clip-path="url(#{uid}-body)">
    <path d={outline} class="inner" filter="url(#{uid}-soft)" />
    {#each lit as s (s.region)}
      <path d={s.d} fill={regionFill(hue, fills[s.region])} filter="url(#{uid}-glow)" />
      <path d={s.d} fill={regionFill(hue, fills[s.region])} filter="url(#{uid}-edge)" />
    {/each}
  </g>
  <path d={outline} class="rim" />
  {#if side === 'back' && !kid}
    <path d={BACK_LINES} class="lines" />
  {:else if kid && side === 'front'}
    {#each KID_EYES as [x, y] (x)}<circle cx={x} cy={y} r="6" class="eye" />{/each}
    <path d={KID_MOUTH} class="mouth" />
  {/if}
  {@render children?.()}
</svg>

<style>
  svg {
    display: block;
    flex: none;
    overflow: visible;
  }
  .shade {
    fill: rgb(var(--shade) / 0.22);
  }
  .inner {
    fill: none;
    stroke: rgb(var(--shade) / 0.32);
    stroke-width: 10;
  }
  .lines {
    fill: none;
    stroke: rgb(var(--glint) / 0.2);
    stroke-width: 1;
    stroke-linecap: round;
    vector-effect: non-scaling-stroke;
  }
  .rim {
    fill: none;
    stroke: rgb(var(--glint) / 0.75);
    stroke-width: 1.2;
    vector-effect: non-scaling-stroke;
  }
  .eye {
    fill: var(--drop-ink);
  }
  .mouth {
    fill: none;
    stroke: var(--drop-ink);
    stroke-width: 3;
    stroke-linecap: round;
  }
</style>
