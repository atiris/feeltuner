<script lang="ts">
  import { conceptCss } from './drop-style';

  interface Props {
    /** One concept id, or two for a two-tone blend. */
    concepts: string[];
    /** Diameter in px. */
    size: number;
    /** A stable number that gives the drop its own resting shape; none keeps the common one. */
    seed?: number;
  }
  let { concepts, size, seed }: Props = $props();

  /** Four corner pairs from the seed's bytes, each 40-60 %, so no two seeded drops match. */
  const shape = $derived.by(() => {
    if (seed === undefined) return undefined;
    const [a, b, c, d] = [0, 8, 16, 24].map((s) => 40 + (((seed >>> s) & 0xff) % 21)) as [number, number, number, number];
    return `${a}% ${100 - a}% ${b}% ${100 - b}% / ${c}% ${d}% ${100 - d}% ${100 - c}%`;
  });

  const colors = $derived(concepts.map(conceptCss));
  const fill = $derived(
    colors.length > 1 ? `linear-gradient(135deg, ${colors[0]} 45%, ${colors[1]} 55%)` : (colors[0] ?? 'transparent'),
  );
</script>

<span class="dot" aria-hidden="true" style:width="{size}px" style:height="{size}px" style:--fill={fill} style:--glow={colors[0]} class:seeded={shape !== undefined} style:--shape={shape}></span>

<style>
  .dot {
    display: inline-block;
    flex: none;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.55), transparent 38%),
      var(--fill);
    /* The tune bubbles' gloss: a lit rim on top, a darker belly, a soft shade below. */
    box-shadow:
      inset 0 1.5px 0 rgb(255 255 255 / 0.45),
      inset 0 0 0 1px rgb(255 255 255 / 0.22),
      inset -4px -6px 10px rgb(0 0 0 / 0.18),
      0 0 18px -4px var(--glow),
      0 4px 10px rgb(0 0 0 / 0.22);
    transition:
      width var(--dur-fast) var(--ease-spring),
      height var(--dur-fast) var(--ease-spring);
  }
  .seeded {
    border-radius: var(--shape);
  }
  @media (prefers-reduced-motion: no-preference) {
    .dot {
      animation: wobble 7s ease-in-out infinite alternate;
    }
    @keyframes wobble {
      to {
        border-radius: 46% 54% 44% 56% / 56% 46% 54% 44%;
      }
    }
  }
</style>
