<script lang="ts">
  import { ICON } from './icons';
  import { onMount } from 'svelte';
  import { ai, initAi } from './ai-state.svelte';
  import { firstRun } from './first-run.svelte';
  import { gfx } from './stage.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import GlassBead from './GlassBead.svelte';
  import { vocab } from './profile-state.svelte';

  /** Status of the optional local AI download, and the grown vocabulary. */
  const SHOW_MS = 9000;

  onMount(() => void initAi());

  const text = $derived.by((): MessageKey | null => {
    if (firstRun.open) return null;
    if (ai.notice) return ai.notice === 'error' ? 'firstrun.ai.notice.error' : 'firstrun.ai.notice.ready';
    if (vocab.notice) return 'growth.notice';
    return null;
  });

  $effect(() => {
    if (!text) return;
    const timer = window.setTimeout(close, SHOW_MS);
    return () => window.clearTimeout(timer);
  });

  function close(): void {
    if (ai.notice) ai.notice = null;
    else vocab.notice = false;
  }
</script>

{#if text}
  <!-- Click anywhere closes it; the close button is the keyboard path. -->
  <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_noninteractive_element_interactions -->
  <div
    class="notice"
    style:--r="{gfx.params.radius * 2 + 28}px"
    role="status"
    data-testid="misty-notice"
    onclick={close}
  >
    <p>{t(text)}</p>
    <GlassBead small label={t('misty.notice.close')} onclick={close}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.close} /></svg>
    </GlassBead>
  </div>
{/if}

<style>
  .notice {
    position: fixed;
    bottom: calc(var(--safe-bottom) + var(--r));
    left: 50%;
    translate: -50% 0;
    z-index: 60;
    display: flex;
    align-items: flex-start;
    gap: var(--s-2);
    width: min(20rem, calc(100vw - 32px));
    padding: var(--s-3) var(--s-2) var(--s-3) var(--s-4);
    border-radius: var(--r-sheet);
    border: 1px solid var(--sheet-line);
    background: var(--sheet-fill);
    box-shadow: 0 18px 40px -18px rgb(var(--shade) / 0.6);
    backdrop-filter: blur(18px);
    font-size: var(--fs-body);
    animation: show var(--dur-base) ease both;
    cursor: pointer;
  }
  p {
    margin: 0;
    flex: 1;
  }
  @keyframes show {
    from {
      opacity: 0;
    }
  }
</style>
