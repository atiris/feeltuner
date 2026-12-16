<script lang="ts">
  import { conceptCss } from './drop-style';

  interface Props {
    /** One concept id, or two for a two-tone blend. */
    concepts: string[];
    /** Diameter in px. */
    size: number;
  }
  let { concepts, size }: Props = $props();

  const colors = $derived(concepts.map(conceptCss));
  const fill = $derived(
    colors.length > 1 ? `linear-gradient(135deg, ${colors[0]} 45%, ${colors[1]} 55%)` : (colors[0] ?? 'transparent'),
  );
</script>

<span class="dot" aria-hidden="true" style:width="{size}px" style:height="{size}px" style:--fill={fill} style:--glow={colors[0]}></span>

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
