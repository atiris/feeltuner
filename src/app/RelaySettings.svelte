<script lang="ts">
  import { onMount } from 'svelte';
  import { cleanRelayUrl } from '../sync/crypto';
  import { t, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import { loadRelay, relayConfig, relayOrNull, saveRelay } from './relay-state.svelte';
  import { activeId } from './session.svelte';

  let address = $state('');
  let status = $state('');
  let busy = $state(false);

  onMount(() => {
    void loadRelay().then(() => (address = relayConfig.url));
  });

  async function change(on: boolean): Promise<void> {
    status = '';
    if (!on) {
      await saveRelay(false, address);
      return;
    }
    const url = cleanRelayUrl(address);
    if (!url) {
      status = t('relay.invalid');
      return;
    }
    busy = true;
    try {
      const health = await fetch(`${url}/healthz`).catch(() => null);
      if (!health?.ok) {
        status = t('relay.unreachable');
        return;
      }
      address = url;
      await saveRelay(true, url);
      const push = await relayOrNull()?.enablePush(activeId(), true).catch(() => 'denied' as const);
      status = `${t(`relay.push.${push ?? 'denied'}` as MessageKey)} ${t('relay.pairAgain')}`;
    } finally {
      busy = false;
    }
  }
</script>

<section class="relay" data-testid="relay-settings" aria-labelledby="relay-title">
  <div class="row">
    <h3 id="relay-title">{t('relay.title')}</h3>
    <LiquidToggle checked={relayConfig.enabled} label={t('relay.title')} disabled={busy} onchange={(on) => void change(on)} />
  </div>
  <p class="muted">{t('relay.body')}</p>
  <label class="field">
    {t('relay.url')}
    <input
      bind:value={address}
      type="url"
      inputmode="url"
      autocomplete="off"
      spellcheck="false"
      placeholder="https://"
      disabled={relayConfig.enabled}
      data-testid="relay-url"
    />
    <span class="muted">{t('relay.urlHint')}</span>
  </label>
  {#if status}<p class="status" role="status" data-testid="relay-status">{status}</p>{/if}
</section>

<style>
  .relay {
    margin-top: 1rem;
    padding: 1rem;
    border-radius: 1.4rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: rgb(255 255 255 / 0.05);
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    max-width: 36rem;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  h3 {
    margin: 0;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .status {
    font-size: var(--fs-0);
    color: var(--c-calm);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  input {
    font: inherit;
    color: var(--text);
    min-height: 2.75rem;
    padding: 0 0.8rem;
    border-radius: 0.9rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
  input:disabled {
    opacity: 0.6;
  }
</style>
