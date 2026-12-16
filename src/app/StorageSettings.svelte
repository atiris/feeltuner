<script module lang="ts">
  import type { StorageErrorKind } from '../storage';

  /** What a finished redirect reported, shown once on the section; set at boot by `main.ts`. */
  export const redirectResult: { error?: StorageErrorKind } = $state({});
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { storageProviders, type ProviderId, type RestoreState } from '../storage';
  import HelpLink from './HelpLink.svelte';
  import { t, type MessageKey } from './i18n.svelte';

  /** Where the person returns after the provider's consent page. */
  const RETURN_TO = '#/settings/data';

  const providers = storageProviders();

  let current = $state<{ id: ProviderId; state: Exclude<RestoreState, 'none'>; account?: string } | null>(null);
  let error = $state<StorageErrorKind | undefined>(redirectResult.error);
  let busy = $state(false);

  const name = (id: ProviderId): string => t(`storage.provider.${id}` as MessageKey);

  async function refresh(): Promise<void> {
    current = null;
    for (const p of providers) {
      const state = await p.restore().catch(() => 'none' as const);
      if (state === 'none') continue;
      current = { id: p.id, state, account: await p.account().catch(() => undefined) };
      return;
    }
  }

  async function connect(id: ProviderId): Promise<void> {
    error = undefined;
    busy = true;
    try {
      await providers.find((p) => p.id === id)?.connect(RETURN_TO);
      await refresh();
    } catch (e) {
      error = (e as { kind?: StorageErrorKind }).kind ?? 'other';
    } finally {
      busy = false;
    }
  }

  async function disconnect(): Promise<void> {
    if (!current) return;
    busy = true;
    try {
      await providers.find((p) => p.id === current!.id)?.disconnect();
    } catch {
      // Forgetting the tokens is local; a revoke that failed leaves nothing to show.
    } finally {
      busy = false;
      await refresh();
    }
  }

  onMount(() => {
    void refresh();
  });
</script>

<section class="storage" data-testid="storage-settings" aria-labelledby="storage-title">
  <h3 id="storage-title">{t('storage.title')}<HelpLink topic="storage" /></h3>

  {#if current}
    <p data-testid="storage-account">
      {current.account ? t('storage.connected').replace('{account}', current.account) : t('storage.connectedNoName')}
      · {name(current.id)}
    </p>
    {#if current.state === 'needs-tap'}
      <p class="muted" role="status" data-testid="storage-tap">
        {t('storage.tap')}
        <button type="button" class="btn soft" disabled={busy} onclick={() => void connect(current!.id)}>{t('storage.continue')}</button>
      </p>
    {/if}
    <button type="button" class="btn soft" disabled={busy} data-testid="storage-disconnect" onclick={() => void disconnect()}>
      {t('storage.disconnect')}
    </button>
  {:else}
    <p>{t('storage.intro')}</p>
    <p class="muted">{t('storage.scope')} {t('storage.sees')}</p>
    {#if providers.some((p) => p.id === 'google')}<p class="muted">{t('storage.google')}</p>{/if}
    <p class="muted"><a href="#/help/storage">{t('storage.more')}</a></p>
    {#if providers.length === 0}
      <p class="muted">{t('storage.none')}</p>
    {:else}
      <div class="buttons">
        {#each providers as p (p.id)}
          <button type="button" class="btn" disabled={busy} data-testid={`storage-connect-${p.id}`} onclick={() => void connect(p.id)}>
            {t('storage.connect').replace('{provider}', name(p.id))}
          </button>
        {/each}
      </div>
    {/if}
  {/if}

  {#if error}<p class="muted" role="status" data-testid="storage-error">{t(`storage.error.${error === 'auth' || error === 'offline' ? error : 'other'}` as MessageKey)}</p>{/if}
</section>

<style>
  .storage {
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
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
</style>
