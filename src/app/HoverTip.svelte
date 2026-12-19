<script lang="ts">
  import type { BeadTip } from './hover-tip.svelte';

  /** The tip a `BeadTip` holds: a small glass pill right above its bead, kept inside the screen. */
  interface Props {
    hint: BeadTip;
    role?: string;
  }
  let { hint, role }: Props = $props();

  const EDGE = 8;
  let width = $state(0);
  const left = $derived(hint.tip ? Math.max(EDGE, Math.min(hint.tip.x - width / 2, innerWidth - width - EDGE)) : 0);
</script>

{#if hint.tip}
  <span class="tip" role="tooltip" data-role={role} bind:clientWidth={width} style:left="{left}px" style:top="{hint.tip.y}px">{hint.tip.text}</span>
{/if}

<style>
  .tip {
    position: fixed;
    z-index: 70;
    transform: translateY(calc(-100% - 6px));
    padding: 0.15rem 0.6rem;
    white-space: nowrap;
    font-size: var(--fs-label);
    color: var(--text);
    border: 1px solid var(--sheet-line);
    border-radius: 999px;
    background: var(--sheet-fill);
    pointer-events: none;
  }
</style>
