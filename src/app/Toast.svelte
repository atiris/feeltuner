<script lang="ts">
  import { composer } from './composer-state.svelte';
  import { dismissToast, toast } from './toast-state.svelte';

  async function undo(): Promise<void> {
    const run = toast.current?.undo?.run;
    dismissToast();
    await run?.();
  }
</script>

<!-- The composer has its controls where the toast sits: the toast waits behind it. -->
{#if toast.current && !composer.open}
  <div class="toast" role="status">
    <span>{toast.current.message}</span>
    {#if toast.current.undo}
      <button type="button" onclick={undo}>{toast.current.undo.label}</button>
    {/if}
  </div>
{/if}

<style>
  .toast {
    position: fixed;
    left: 50%;
    /* Above Misty's row, so the toast never covers Misty or the beads. */
    bottom: calc(var(--dock-top) + 0.5rem + var(--safe-bottom));
    transform: translateX(-50%);
    z-index: 70;
    display: flex;
    align-items: center;
    gap: 0.9rem;
    max-width: calc(100vw - 2rem);
    padding: 0.6rem 0.6rem 0.6rem 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: color-mix(in oklab, var(--ink-1) 85%, transparent);
    backdrop-filter: blur(18px) saturate(1.4);
  }
  button {
    font: inherit;
    font-weight: 600;
    color: var(--text);
    min-height: 2.5rem;
    padding: 0 1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.25);
    background: rgb(255 255 255 / 0.1);
    cursor: pointer;
  }
</style>
