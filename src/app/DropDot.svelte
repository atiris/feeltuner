<script lang="ts">
  import { seedOf, sizeJitter } from '../gfx/variation';
  import { conceptCss, dropShape, fidget, motionOf } from './drop-style';
  import { gfx } from './stage.svelte';

  interface Props {
    /** One concept id, or two for a two-tone blend. */
    concepts: string[];
    /** Diameter in px. */
    size: number;
    /** A stable number that gives the drop its own resting shape; else its concepts pick one. */
    seed?: number;
    /** Its rim stretches toward a near mouse pointer (`rim.ts`). */
    rim?: boolean;
    /** False when a parent moves the drop with its face (`FaceDrop`). */
    alive?: boolean;
  }
  let { concepts, size, seed, rim = false, alive = true }: Props = $props();

  /** The family motion of the first concept, inherited down the tree; none on the static tier. */
  const motion = $derived(alive && gfx.tier !== 'static' ? motionOf(concepts[0] ?? '') : '');

  /** No two kinds of drop share one mold: shape and a slight size change come from the seed. */
  const own = $derived(seed ?? seedOf(concepts.join('+')));
  const shape = $derived(dropShape(own));
  /** The outline it slowly wobbles toward, its own too. */
  const sway = $derived(dropShape(own ^ 0x5bd1e995));
  /** Chosen once per mount, so no two drops move in step: a random start and a period of 0.7-1.3x. */
  const phase = Math.random() * 8;
  const period = 0.7 + Math.random() * 0.6;
  const px = $derived(Math.round(size * sizeJitter(own, 0.06)));

  const colors = $derived(concepts.map(conceptCss));
  const fill = $derived(
    colors.length > 1 ? `linear-gradient(135deg, ${colors[0]} 45%, ${colors[1]} 55%)` : (colors[0] ?? 'transparent'),
  );
</script>

{#snippet dot()}
  <span class="dot" aria-hidden="true" data-rim={rim ? '' : undefined} style:width="{px}px" style:height="{px}px" style:--fill={fill} style:--glow={colors[0]} style:--shape={shape} style:--sway={sway}></span>
{/snippet}

{#if motion}
  <span class="mo mo-{motion}" {@attach motion === 'out_of_sorts' ? fidget : undefined} style:--u={px / 76} style:--delay="{-phase}s" style:--k={period}>{@render dot()}</span>
{:else}
  {@render dot()}
{/if}

<style>
  .dot {
    display: inline-block;
    flex: none;
    border-radius: var(--shape);
    background:
      var(--reflection, linear-gradient(transparent, transparent)), radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 38%),
      var(--fill);
    /* The tune bubbles' gloss: a lit rim on top, a darker belly, a soft shade below. */
    box-shadow:
      inset 0 1.5px 0 rgb(var(--glint) / 0.45),
      inset 0 0 0 1px rgb(var(--glint) / 0.22),
      inset -4px -6px 10px rgb(var(--shade) / 0.18),
      0 0 18px -4px var(--glow),
      0 4px 10px rgb(var(--shade) / 0.22);
    transition:
      width var(--dur-fast) var(--ease-spring),
      height var(--dur-fast) var(--ease-spring);
  }
  @media (prefers-reduced-motion: no-preference) {
    .dot {
      animation: wobble 7s ease-in-out infinite alternate;
    }
    :global(.mo-in_between) > .dot {
      animation: hesitate calc(9s * var(--k, 1)) ease-in-out var(--delay, 0s) infinite;
    }
    @keyframes hesitate {
      0%, 12%, 100% { border-radius: 35% 65% 65% 35% / 48% 50% 50% 52%; }
      24%, 32% { border-radius: 64% 36% 36% 64% / 50% 46% 54% 50%; }
      42% { border-radius: 48% 52% 39% 61% / 41% 36% 64% 59%; }
      56%, 66% { border-radius: 34% 66% 60% 40% / 54% 46% 54% 46%; }
      80%, 85% { border-radius: 60% 40% 36% 64% / 54% 52% 48% 46%; }
    }
    /* Turn the lighting across the curved surface while the silhouette stays put. */
    :global(.mo-disgust) > .dot,
    :global(.mo-fear) > .dot {
      --x: calc(32% + 28% * var(--drop-yaw));
      --y: calc(26% + 41% * var(--drop-sink));
      /* Diffuse the reflection near the bottom without blurring the glass outline. */
      --diffuse: clamp(0, (var(--drop-sink) - 0.58) / 0.42, 1);
      --rx: calc(38% + 21% * var(--drop-sink) + 22% * var(--diffuse));
      --ry: calc((38% - 10% * var(--drop-sink) + 15% * var(--diffuse)) * (1 - 0.2 * var(--drop-squint)));
      --lx: calc((-4px + 6px * var(--drop-yaw)) * var(--u));
      --ly: calc((-6px + 10px * var(--drop-sink)) * var(--u));
      background:
        var(--reflection, linear-gradient(transparent, transparent)),
        radial-gradient(ellipse var(--rx) var(--ry) at var(--x) var(--y),
          rgb(var(--glint) / calc(0.5 - 0.19 * var(--diffuse))),
          rgb(var(--glint) / calc(0.25 - 0.08 * var(--diffuse))) 50%,
          transparent),
        var(--fill);
      box-shadow:
        inset calc(-0.2 * var(--lx)) calc(-0.25 * var(--ly)) 1px rgb(var(--glint) / 0.5),
        inset 0 0 0 1px rgb(var(--glint) / 0.22),
        inset var(--lx) var(--ly) calc(12px + 9px * var(--diffuse)) rgb(var(--shade) / 0.21),
        0 0 18px -4px var(--glow),
        0 4px 10px rgb(var(--shade) / 0.22);
    }
    @keyframes wobble {
      to {
        border-radius: var(--sway);
      }
    }
  }
</style>
