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
      <button type="button" class="btn" onclick={undo}>{toast.current.undo.label}</button>
    {/if}
  </div>
{/if}

<style>
  .toast {
    position: fixed;
    inset-inline: 0;
    margin-inline: auto;
    /* Above Misty's row, so the toast never covers Misty or the beads. */
    bottom: calc(var(--dock-top) + 0.5rem + var(--safe-bottom));
    z-index: 70;
    display: flex;
    align-items: center;
    gap: 0.9rem;
    width: max-content;
    max-width: calc(100vw - 32px);
    padding: 0.4rem 0.4rem 0.4rem 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: var(--sheet-fill);
    backdrop-filter: blur(18px);
  }
</style>
