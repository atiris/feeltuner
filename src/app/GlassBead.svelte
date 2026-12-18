<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  /**
   * The one round control (`.specify/design-rules.md`): the one glass of `theme.css`
   * (`.glass`), solid while pressed or open (the caller sets the aria state). The rim
   * (rim.ts) and the press wobble (press.ts) find it by that class. A link when `href` is given.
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
</script>

{#if href && !disabled}
  <a class="bead glass" class:on={pressed} class:small {href} bind:this={el} aria-label={label} {onclick} {...rest as object}>
    {@render children()}
  </a>
{:else}
  <button class="bead glass" class:on={pressed} class:small type="button" bind:this={el} aria-label={label} {disabled} {onclick} {...rest}>
    {@render children()}
  </button>
{/if}

<style>
  /* The bead keeps its approved clear fill in every theme (themes.md); the rest is the one glass. */
  .bead:not(.on) {
    --fill: var(--bead-fill);
    --fill-hover: var(--bead-fill-hover);
    --fill-press: var(--bead-fill);
    color: var(--icon);
  }
  .bead {
    --cap: var(--bead);
    /* Always round: a long title or row beside it never squeezes the bead. */
    flex: none;
    width: var(--bead);
    height: var(--bead);
    padding: 0;
    display: grid;
    place-items: center;
    border-radius: 50%;
    pointer-events: auto;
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
  .bead :global(svg) {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
