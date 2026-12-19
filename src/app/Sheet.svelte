<script lang="ts">
  import { ICON } from './icons';
  import type { Snippet } from 'svelte';
  import GlassBead from './GlassBead.svelte';
  import ScrollThumb from './ScrollThumb.svelte';
  import { t } from './i18n.svelte';

  interface Props {
    label: string;
    onclose: () => void;
    children: Snippet;
    /** Above the full-screen welcome. */
    raised?: boolean;
    /** The first row: the title and the close bead; also the dialog name. */
    title?: string;
    /** Next to the title, before the close bead (a help link). */
    aside?: Snippet;
    /** Left of the title in the first row (a feeling's drop); the title then reads a step larger. */
    lead?: Snippet;
    /** False for a sheet that cannot be dismissed (the lock): no close bead. */
    closable?: boolean;
  }
  let { label, onclose, children, raised = false, title, aside, lead, closable = true }: Props = $props();

  /** The sheet lives on the body: the app root is a stacking context below the dock. */
  function portal(node: HTMLElement): { destroy(): void } {
    document.body.append(node);
    return { destroy: () => node.remove() };
  }

  let dialog: HTMLElement | undefined = $state();

  $effect(() => {
    // Closing hands the focus back to what opened the sheet.
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    dialog?.querySelector<HTMLElement>('input, textarea, button:not(.title-row button)')?.focus();
    return () => {
      if (opener?.isConnected) opener.focus();
    };
  });
</script>

<svelte:window onkeydown={(e) => e.key === 'Escape' && onclose()} />

<div use:portal>
  <div class="scrim" class:raised onpointerdown={onclose} aria-hidden="true"></div>
  <div class="sheet" class:raised role="dialog" aria-modal="true" aria-label={title ?? label} bind:this={dialog} data-own-thumb>
    {#if title}
      <div class="title-row" class:led={lead}>
        {@render lead?.()}
        <h3>{title}{@render aside?.()}</h3>
        {#if closable}
          <GlassBead label={t('choice.close')} onclick={onclose}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.close} /></svg>
          </GlassBead>
        {/if}
      </div>
    {/if}
    {@render children()}
  </div>
  {#if dialog}<ScrollThumb target={dialog} />{/if}
</div>

<style>
  .scrim {
    position: fixed;
    inset: 0;
    z-index: 60;
    background: var(--scrim);
  }
  .scrim.raised {
    z-index: 90;
  }
  .sheet.raised {
    z-index: 91;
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
    border-radius: var(--r-sheet) var(--r-sheet) 0 0;
    border: 1px solid var(--sheet-line);
    background: var(--sheet-fill);
    backdrop-filter: blur(18px);
  }
  @media (min-width: 900px) {
    .sheet {
      left: 50%;
      right: auto;
      width: 36rem;
      transform: translateX(-50%);
      bottom: 1rem;
      border-radius: var(--r-sheet);
    }
  }
  .sheet :global(h3) {
    margin: 0;
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .sheet :global(label) {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .title-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--s-3);
  }
  /* With a lead the title takes the room between it and the close bead. */
  .title-row.led > :global(:first-child) {
    flex: none;
  }
  .title-row.led h3 {
    flex: 1;
    font-size: 1.45rem;
    line-height: 1.2;
  }
  .sheet :global(.actions) {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
</style>
