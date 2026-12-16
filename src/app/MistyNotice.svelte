<script lang="ts">
  import { onMount } from 'svelte';
  import { ai, initAi } from './ai-state.svelte';
  import { dock } from './dock-state.svelte';
  import { firstRun } from './first-run.svelte';
  import { gfx } from './stage.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { hint } from './concept-hint.svelte';

  /**
   * Misty's one short bubble at his corner: the AI the welcome asked for is ready (or
   * failed), or, the first time Tune opens, that he explains a feeling he is dragged onto.
   */
  const SHOW_MS = 9000;

  onMount(() => void initAi());

  const text = $derived.by((): MessageKey | null => {
    if (firstRun.open) return null;
    if (ai.notice) return ai.notice === 'error' ? 'firstrun.ai.notice.error' : 'firstrun.ai.notice.ready';
    return hint.tip ? 'misty.hint.tip' : null;
  });

  $effect(() => {
    if (!text) return;
    const timer = window.setTimeout(close, SHOW_MS);
    return () => window.clearTimeout(timer);
  });

  function close(): void {
    if (ai.notice) ai.notice = null;
    else hint.tip = false;
  }
</script>

{#if text}
  <!-- Click anywhere closes it; the close button is the keyboard path. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <div
    class="notice"
    data-side={dock.side}
    style:--r="{gfx.params.radius * 2 + 28}px"
    role="status"
    data-testid="misty-notice"
    onclick={close}
  >
    <p>{t(text)}</p>
    <button type="button" onclick={close} aria-label={t('misty.notice.close')}>&times;</button>
  </div>
{/if}

<style>
  .notice {
    position: fixed;
    bottom: calc(var(--safe-bottom) + var(--r));
    z-index: 60;
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    width: min(20rem, calc(100vw - 2rem));
    padding: 0.8rem 0.6rem 0.8rem 1rem;
    border-radius: 1.3rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: color-mix(in oklab, var(--ink-1) 70%, transparent);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.14),
      0 18px 40px -18px rgb(0 0 0 / 0.6);
    backdrop-filter: blur(14px);
    animation: show var(--dur-base) ease both;
    cursor: pointer;
  }
  .notice[data-side='left'] {
    left: max(1rem, var(--safe-left));
  }
  .notice[data-side='right'] {
    right: max(1rem, var(--safe-right));
  }
  p {
    margin: 0;
    flex: 1;
  }
  button {
    font: inherit;
    font-size: var(--fs-2);
    line-height: 1;
    min-width: 2.75rem;
    min-height: 2.75rem;
    margin: -0.5rem -0.2rem 0 0;
    color: var(--text-dim);
    border: 0;
    background: none;
    cursor: pointer;
  }
  @keyframes show {
    from {
      opacity: 0;
    }
  }
</style>
