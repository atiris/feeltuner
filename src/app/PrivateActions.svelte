<script lang="ts">
  import { ICON } from './icons';
  import { getDb } from '../data/db';
  import type { Peer } from '../data/peers';
  import { deletePrivate } from '../data/private-store';
  import type { SharedRecord } from '../data/talks';
  import type { PrivateRecord } from '../domain/journal';
  import GlassBead from './GlassBead.svelte';
  import Sheet from './Sheet.svelte';
  import { t } from './i18n.svelte';
  import { adapter } from './relay-state.svelte';
  import { activeId } from './session.svelte';
  import { showToast } from './toast-state.svelte';

  /** A private record's journal row actions: one-item share to each reachable paired person, and a hard delete. */
  let { record, peers, onremoved }: { record: PrivateRecord; peers: readonly Peer[]; onremoved: () => void } = $props();

  let removing = $state(false);

  async function confirmRemove(): Promise<void> {
    removing = false;
    await deletePrivate(await getDb(), record.id);
    onremoved();
  }

  /** What of a record travels: its needs or its ratings, never its note. */
  function shared(): SharedRecord {
    if (record.record === 'partner') return { record: 'partner', miss: record.miss, give: record.give };
    return {
      record: 'intimate',
      ...(record.desire ? { desire: record.desire } : {}),
      ...(record.satisfaction ? { satisfaction: record.satisfaction } : {}),
      ...(record.activity ? { activity: record.activity } : {}),
    };
  }

  /** Sends the record, on purpose, to the one paired person chosen. */
  async function share(peer: Peer): Promise<void> {
    let sent = false;
    try {
      sent = !!(await adapter().sendTalk(activeId(), JSON.parse(JSON.stringify(peer)), { type: 'record', ...shared() }));
    } catch {
      sent = false;
    }
    showToast({ message: t(sent ? 'people.recordOut' : 'people.failed'), undo: null });
  }
</script>

<span class="row-actions">
  {#each peers as peer (peer.id)}
    <button type="button" class="btn" data-role="private-share" onclick={() => void share(peer)}>
      {peers.length > 1 ? `${t('private.share')} · ${peer.name}` : t('private.share')}
    </button>
  {/each}
  <GlassBead label={t('journal.record.remove')} data-role="private-delete" onclick={() => (removing = true)}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.close} /></svg>
  </GlassBead>
</span>

{#if removing}
  <Sheet label={t('private.delete.title')} title={t('private.delete.title')} onclose={() => (removing = false)}>
    <p class="body">{t('private.delete.body')}</p>
    <div class="actions">
      <button type="button" class="btn primary" data-role="private-delete-confirm" onclick={() => void confirmRemove()}>{t('entry.delete')}</button>
    </div>
  </Sheet>
{/if}

<style>
  .row-actions {
    flex: none;
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    align-items: center;
    gap: 0.3rem;
    max-width: 50%;
  }
  .body {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
</style>
