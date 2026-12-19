<script lang="ts">
  import { seedOf } from '../gfx/variation';
  import { dropShape } from './drop-style';

  /**
   * A choice that is not a feeling (`.specify/design-rules.md` "Option drop"): the feeling
   * drop's glass in the light palette by position, the icon barely visible, the label under it.
   */
  interface Props {
    /** Its place in the list, 0-based: the colour is `--opt-(index % 10 + 1)`. */
    index: number;
    /** An svg path in a 24 px box. */
    icon: string;
    label: string;
    /** Diameter in px. */
    size: number;
    pressed?: boolean;
    onclick?: () => void;
    kind?: string;
  }
  let { index, icon, label, size, pressed, onclick, kind }: Props = $props();

  /** Its own resting outline and the one it slowly wobbles toward, like a feeling drop; no two drops move in step. */
  const own = $derived(seedOf(`${kind ?? label}:${index}`));
  const phase = Math.random() * 8;
  const period = 0.7 + Math.random() * 0.6;
</script>

<button type="button" class="pick" data-kind={kind} aria-pressed={pressed} {onclick}>
  <span class="orb" class:pressed style:--fill="var(--opt-{(index % 10) + 1})" style:width="{size}px" style:height="{size}px" style:--shape={dropShape(own)} style:--sway={dropShape(own ^ 0x5bd1e995)} style:--delay="{-phase}s" style:--k={period}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={icon} /></svg>
  </span>
  <span class="name">{label}</span>
</button>

<style>
  .pick {
    width: 100%;
    min-height: 48px;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    padding: 0.3rem 0;
    font: inherit;
    color: var(--text);
    background: none;
    border: 0;
    border-radius: 1rem;
    cursor: pointer;
    pointer-events: auto;
    -webkit-tap-highlight-color: transparent;
  }
  .pick:focus-visible {
    outline: none;
  }
  .pick:focus-visible .orb {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  /* The feeling drop's gloss on a pale fill; the picked one gets the white ring, no size change. */
  .orb {
    display: grid;
    place-items: center;
    border-radius: var(--shape);
    color: var(--icon);
    background:
      radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 38%),
      var(--fill);
    box-shadow:
      inset 0 1.5px 0 rgb(var(--glint) / 0.45),
      inset 0 0 0 1px rgb(var(--glint) / 0.22),
      inset -4px -6px 10px rgb(var(--shade) / 0.18),
      0 4px 10px rgb(var(--shade) / 0.22);
  }
  @media (prefers-reduced-motion: no-preference) {
    .orb {
      animation: wobble calc(7s * var(--k)) ease-in-out var(--delay) infinite alternate;
    }
    @keyframes wobble {
      to {
        border-radius: var(--sway);
      }
    }
  }
  .orb.pressed {
    outline: 2px solid #fff;
    outline-offset: 0;
  }
  :global([data-contrast='high']) .orb {
    box-shadow:
      inset 0 0 0 2px var(--text),
      0 4px 10px rgb(var(--shade) / 0.22);
  }
  svg {
    width: 30px;
    height: 30px;
    opacity: 0.35;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .name {
    font-size: 14px;
    line-height: 1.2;
    text-align: center;
    letter-spacing: -0.015em;
    hyphens: auto;
    overflow-wrap: break-word;
  }
</style>
