<script lang="ts">
  import type { BodyRegion } from '../domain/body';
  import { KID_OUTLINE, VIEW_H, VIEW_W, regionFill, shapesOf, type Side } from './body-figure';

  /** A still figure: the journal thumbnail and the stats heat figure. */
  interface Props {
    side: Side;
    /** How full each region looks, 0..1; missing regions stay empty. */
    fills: Partial<Record<BodyRegion, number>>;
    hue: number;
    height: number;
    kid?: boolean;
  }
  let { side, fills, hue, height, kid = false }: Props = $props();
  const whole = $derived(fills.whole ?? 0);
</script>

<svg viewBox="0 0 {VIEW_W} {VIEW_H}" width={(height * VIEW_W) / VIEW_H} {height} aria-hidden="true">
  {#if whole > 0}
    <ellipse cx="100" cy="200" rx="96" ry="196" fill={regionFill(hue, whole * 0.5)} />
  {/if}
  {#if kid}<path d={KID_OUTLINE} class="outline" />{/if}
  {#each shapesOf(kid, side) as s (s.region)}
    <path d={s.d} class="part" style:fill={fills[s.region] ? regionFill(hue, fills[s.region]) : undefined} />
  {/each}
</svg>

<style>
  svg {
    display: block;
    flex: none;
  }
  .outline {
    fill: rgb(255 255 255 / 0.05);
    stroke: rgb(255 255 255 / 0.2);
    stroke-width: 3;
  }
  .part {
    fill: rgb(255 255 255 / 0.08);
    stroke: rgb(255 255 255 / 0.22);
    stroke-width: 3;
  }
</style>
