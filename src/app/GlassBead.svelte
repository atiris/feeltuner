<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  /**
   * The one round control (`.specify/design-rules.md`): clear glass, a highlight, a soft
   * shadow; solid white with dark ink while pressed or open (the caller sets the aria state). A link when `href` is given.
   */
  type Props = {
    label: string;
    pressed?: boolean;
    disabled?: boolean;
    href?: string;
    /** 32 px inside a 44 px hit area, next to a heading or a row (Help mark size). */
    small?: boolean;
    onclick?: (e: MouseEvent) => void;
    el?: HTMLElement;
    children: Snippet;
  } & Omit<HTMLButtonAttributes, 'children' | 'onclick' | 'disabled'>;

  let { label, pressed, disabled = false, small = false, href, onclick, el = $bindable(), children, ...rest }: Props = $props();

  /** Set on a press, cleared when the wobble ends, so every press wobbles again. */
  let wobble = $state(false);
</script>

{#if href && !disabled}
  <a
    class="bead"
    class:wobble
    class:on={pressed}
    class:small
    {href}
    bind:this={el}
    aria-label={label}
    onpointerdown={() => (wobble = true)}
    onanimationend={() => (wobble = false)}
    {onclick}
    {...rest as object}
  >
    {@render children()}
  </a>
{:else}
  <button
    class="bead"
    class:wobble
    class:on={pressed}
    class:small
    type="button"
    bind:this={el}
    aria-label={label}
    {disabled}
    onpointerdown={() => (wobble = true)}
    onanimationend={() => (wobble = false)}
    {onclick}
    {...rest}
  >
    {@render children()}
  </button>
{/if}

<style>
  .bead {
    width: var(--bead);
    height: var(--bead);
    padding: 0;
    display: grid;
    place-items: center;
    border: 1px solid var(--glass-line);
    border-radius: 50%;
    color: var(--icon);
    background:
      var(--reflection, linear-gradient(transparent, transparent)),
      radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.5) 0 6%, transparent 22%),
      var(--bead-fill);
    box-shadow:
      inset 0 1px 0 rgb(var(--glint) / 0.3),
      0 3px 8px rgb(var(--shade) / 0.28);
    backdrop-filter: blur(10px);
    pointer-events: auto;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .bead {
    transition:
      background-color var(--dur-fast) var(--ease-out),
      border-color var(--dur-fast) var(--ease-out),
      box-shadow var(--dur-fast) var(--ease-out);
  }
  /* Hover (theme.css, Hover): the glass catches more light and rises in its shadow; nothing moves. */
  @media (hover: hover) and (pointer: fine) {
    .bead:hover:not(:disabled) {
      border-color: var(--glass-line-hover);
      background-color: var(--bead-fill-hover);
      box-shadow:
        inset 0 1px 0 rgb(var(--glint) / 0.4),
        var(--lift-hover);
    }
    .bead.on:hover:not(:disabled) {
      border-color: transparent;
      background-color: var(--solid-fill-hover);
    }
  }
  .bead.small {
    --bead: 32px;
    position: relative;
  }
  .bead.small::after {
    content: '';
    position: absolute;
    inset: -6px;
  }
  .bead.on {
    border-color: transparent;
    background: var(--solid-fill);
    color: var(--solid-ink);
  }
  .bead:disabled {
    opacity: 0.6;
    cursor: default;
  }
  .bead :global(svg) {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .wobble {
    animation: wobble 480ms cubic-bezier(0.3, 0.7, 0.4, 1);
  }
  @keyframes wobble {
    20% {
      transform: scale(1.12, 0.88);
    }
    45% {
      transform: scale(0.94, 1.06);
    }
    70% {
      transform: scale(1.03, 0.97);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .wobble {
      animation: none;
    }
  }
</style>
