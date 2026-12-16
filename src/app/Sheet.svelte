<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label: string;
    onclose: () => void;
    children: Snippet;
  }
  let { label, onclose, children }: Props = $props();

  /** The sheet lives on the body: the app root is a stacking context below the dock. */
  function portal(node: HTMLElement): { destroy(): void } {
    document.body.append(node);
    return { destroy: () => node.remove() };
  }

  let dialog: HTMLElement | undefined = $state();

  $effect(() => {
    // Closing hands the focus back to what opened the sheet.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.querySelector<HTMLElement>('input, textarea, button')?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div use:portal>
  <div class="scrim" onpointerdown={onclose} aria-hidden="true"></div>
  <div class="sheet" role="dialog" aria-modal="true" aria-label={label} bind:this={dialog}>
    {@render children()}
  </div>
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: rgb(0 0 0 / 0.45);
  }
  .sheet {
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 61;
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    max-height: 88dvh;
    overflow-y: auto;
    padding: 1.2rem var(--space) calc(1.2rem + var(--safe-bottom));
    border-radius: 1.6rem 1.6rem 0 0;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: color-mix(in oklab, var(--ink-1) 88%, transparent);
    backdrop-filter: blur(22px) saturate(1.4);
  }
  @media (min-width: 900px) {
    .sheet {
      left: 50%;
      right: auto;
      width: 36rem;
      transform: translateX(-50%);
    }
  }
  .sheet :global(h3) {
    margin: 0;
  }
  .sheet :global(label) {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .sheet :global(input:not([type='range'])),
  .sheet :global(textarea) {
    font: inherit;
    color: var(--text);
    padding: 0.6rem 0.8rem;
    border-radius: 0.9rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
  .sheet :global(.actions) {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .sheet :global(.btn) {
    font: inherit;
    font-weight: 600;
    color: var(--text);
    min-height: 2.75rem;
    padding: 0 1.1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.25);
    background: rgb(255 255 255 / 0.1);
    cursor: pointer;
  }
  .sheet :global(.btn.soft) {
    background: transparent;
    font-weight: 500;
  }
  .sheet :global(.btn.danger) {
    color: var(--c-threat);
  }
</style>
