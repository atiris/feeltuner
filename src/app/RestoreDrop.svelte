<script lang="ts">
  import { conceptCss, dropShape } from './drop-style';
  import { seedOf } from '../gfx/variation';
  import { gfx } from './stage.svelte';

  /** The welcome's restore drop: yellow and blue blending across a soft wave that turns and drifts. */
  interface Props {
    size: number;
  }
  let { size }: Props = $props();

  const yellow = conceptCss('joy');
  /** A clear welcome blue, not the teal of the calm family. */
  const BLUE = 'oklch(0.7 0.14 250)';
  const shape = dropShape(seedOf('joy+calm'));
  const alive = $derived(gfx.tier !== 'static');

  /** An irregular edge that repeats every 100 units, so sliding it by 100 loops without a seam. */
  const wave = (() => {
    const pts: string[] = [];
    for (let x = -100; x <= 200; x += 2) {
      const a = (2 * Math.PI * x) / 100;
      const y = 50 + 5 * Math.sin(2 * a) + 2.5 * Math.sin(3 * a + 1.3) + 0.7 * Math.sin(5 * a + 0.4);
      pts.push(`${x} ${y.toFixed(2)}`);
    }
    return `M ${pts.join(' L ')} L 200 260 L -100 260 Z`;
  })();
</script>

<span class="drop" class:alive aria-hidden="true" style:width="{size}px" style:height="{size}px" style:--shape={shape} style:--glow={yellow}>
  <svg class="turn" viewBox="0 0 100 100" preserveAspectRatio="none" style:background={yellow}>
    <g class="drift"><path class="slide" d={wave} fill={BLUE} /></g>
  </svg>
  <span class="gloss"></span>
</span>

<style>
  .drop {
    position: relative;
    display: inline-block;
    flex: none;
    border-radius: var(--shape);
    overflow: hidden;
    box-shadow:
      0 0 18px -4px var(--glow),
      0 4px 10px rgb(var(--shade) / 0.22);
  }
  /* Larger than the drop, so its corners stay covered while it turns. */
  .turn {
    position: absolute;
    inset: -25%;
    width: 150%;
    height: 150%;
  }
  .drift {
    filter: blur(10px);
  }
  .gloss {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 38%);
    box-shadow:
      inset 0 1.5px 0 rgb(var(--glint) / 0.45),
      inset 0 0 0 1px rgb(var(--glint) / 0.22),
      inset -4px -6px 10px rgb(var(--shade) / 0.18);
  }
  @media (prefers-reduced-motion: no-preference) {
    .alive .turn {
      animation: turn 14s linear infinite;
    }
    /* Now more yellow, now more blue. */
    .alive .drift {
      animation: drift 9s ease-in-out infinite alternate;
    }
    .alive .slide {
      animation: slide 11s linear infinite;
    }
  }
  @keyframes turn {
    to {
      transform: rotate(1turn);
    }
  }
  @keyframes drift {
    from {
      transform: translateY(-13px);
    }
    to {
      transform: translateY(13px);
    }
  }
  @keyframes slide {
    to {
      transform: translateX(-100px);
    }
  }
</style>
