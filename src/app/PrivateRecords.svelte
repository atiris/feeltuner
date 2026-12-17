<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listIntimate } from '../data/intimate';
  import { listPartner } from '../data/partner';
  import { listPeers, type Peer } from '../data/peers';
  import { deletePrivate } from '../data/private-store';
  import { isKidMode } from '../domain/profile';
  import type { IntimateEntry } from '../domain/intimate';
  import type { PartnerEntry } from '../domain/partner';
  import type { SharedRecord } from '../data/talks';
  import { composer } from './composer-state.svelte';
  import GlassBead from './GlassBead.svelte';
  import Sheet from './Sheet.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import { lock } from './lock-state.svelte';
  import { featureOn } from './profile-state.svelte';
  import { adapter, relayConfig } from './relay-state.svelte';
  import { reachable } from './share-out';
  import { activeId, isGuest, session } from './session.svelte';
  import { showToast } from './toast-state.svelte';

  /** The private partner and intimate records of the open profile: a collapsed list with delete and one-item share. */
  type Item = ({ record: 'partner' } & PartnerEntry) | ({ record: 'intimate' } & IntimateEntry);

  const msg = (key: string): string => t(key as MessageKey);
  let items = $state.raw<Item[]>([]);
  let open = $state(false);
  let status = $state('');
  /** Paired people the relay reaches: a record goes to the one chosen, never to all. */
  let peers = $state.raw<Peer[]>([]);
  /** Bumped by each load and each lock: a load that finishes after a newer one or a lock is dropped. */
  let epoch = 0;

  const hidden = $derived(isGuest() || isKidMode(session.profile));

  async function load(): Promise<void> {
    const mine = ++epoch;
    if (hidden) {
      items = [];
      return;
    }
    const db = await getDb();
    const id = activeId();
    // A locked profile reads nothing: both lists throw until the PIN opens it.
    const [partner, intimate] = await Promise.all([
      listPartner(db, id).catch(() => []),
      featureOn('sex') ? listIntimate(db, id).catch(() => []) : Promise.resolve([]),
    ]);
    const reach = relayConfig.enabled ? (await listPeers(db, id)).filter(reachable) : [];
    if (mine !== epoch || lock.locked) return;
    peers = reach;
    items = [
      ...partner.map((e): Item => ({ record: 'partner', ...e })),
      ...intimate.map((e): Item => ({ record: 'intimate', ...e })),
    ].sort((a, b) => b.time - a.time);
  }

  onMount(() => void load().catch(() => (items = [])));
  let wasOpen = false;
  $effect(() => {
    const now = composer.open;
    if (wasOpen && !now) void load().catch(() => (items = []));
    wasOpen = now;
  });
  // Locked: nothing readable stays in memory here; the PIN brings the list back.
  let wasLocked = false;
  $effect(() => {
    const locked = lock.locked;
    if (locked) {
      epoch++;
      items = [];
      open = false;
      removing = null;
    } else if (wasLocked) void load().catch(() => (items = []));
    wasLocked = locked;
  });

  const when = (time: number): string =>
    new Date(time).toLocaleString(currentLang(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  function text(item: Item): string {
    if (item.record === 'partner') {
      const needs = [
        item.miss.length ? `${t('people.recordMiss')}: ${item.miss.map((n) => msg(`relneed.${n}`)).join(', ')}` : '',
        item.give.length ? `${t('people.recordGive')}: ${item.give.map((n) => msg(`relneed.${n}`)).join(', ')}` : '',
      ].filter(Boolean);
      const parts = [
        needs.length ? `${t('people.relNeeds')} - ${needs.join(' · ')}` : '',
        item.atmosphere ? `${t('partner.atmosphere')} ${item.atmosphere}/5` : '',
      ];
      return parts.filter(Boolean).join(' · ');
    }
    const parts = [
      item.desire ? `${t('intimate.desire')} ${item.desire}/5` : '',
      item.activity ? msg(`intimate.activity.${item.activity}`) : '',
      item.satisfaction ? `${t('intimate.satisfaction')} ${item.satisfaction}/5` : '',
    ];
    return parts.filter(Boolean).join(' · ');
  }

  /** The record waiting for the confirmation; a private delete is hard, with no undo. */
  let removing = $state.raw<Item | null>(null);
  async function confirmRemove(): Promise<void> {
    if (!removing) return;
    const id = removing.id;
    removing = null;
    await deletePrivate(await getDb(), id);
    await load();
  }

  /** What of a record travels: its needs or its ratings, never text. */
  function shared(item: Item): SharedRecord {
    if (item.record === 'partner') return { record: 'partner', miss: item.miss, give: item.give };
    return {
      record: 'intimate',
      ...(item.desire ? { desire: item.desire } : {}),
      ...(item.satisfaction ? { satisfaction: item.satisfaction } : {}),
      ...(item.activity ? { activity: item.activity } : {}),
    };
  }

  /** Sends one record, on purpose, to the one paired person chosen. */
  async function share(item: Item, peer: Peer): Promise<void> {
    status = '';
    try {
      const sent = await adapter().sendTalk(activeId(), JSON.parse(JSON.stringify(peer)), { type: 'record', ...shared(item) });
      status = sent ? t('people.sent') : t('people.failed');
      if (sent) showToast({ message: t('people.recordOut'), undo: null });
    } catch {
      status = t('people.failed');
    }
  }
</script>

{#if items.length}
  <details class="private glass-card fold" data-testid="private-records" bind:open>
    <summary data-role="private-toggle">{t('private.title')} ({items.length})</summary>
    <ul>
      {#each items as item (item.id)}
        <li data-record={item.record} data-id={item.id}>
          <span class="text"><b>{when(item.time)}</b> {text(item) || t('journal.record.empty')}</span>
          {#each peers as peer (peer.id)}
            <button type="button" class="btn" data-role="private-share" onclick={() => void share(item, peer)}>
              {peers.length > 1 ? `${t('private.share')} · ${peer.name}` : t('private.share')}
            </button>
          {/each}
          <GlassBead label={t('journal.record.remove')} data-role="private-delete" onclick={() => (removing = item)}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
          </GlassBead>
        </li>
      {/each}
    </ul>
    {#if status}<p class="status" role="status">{status}</p>{/if}
  </details>
{/if}

{#if removing}
  <Sheet label={t('private.delete.title')} title={t('private.delete.title')} onclose={() => (removing = null)}>
    <p class="status">{t('private.delete.body')}</p>
    <div class="actions">
      <button type="button" class="btn primary" data-role="private-delete-confirm" onclick={() => void confirmRemove()}>{t('entry.delete')}</button>
    </div>
  </Sheet>
{/if}

<style>
  .private {
    margin: 0 0 0.75rem;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 56px;
    padding: 0.4rem 0;
  }
  li + li {
    border-top: 1px solid rgb(255 255 255 / 0.12);
  }
  .text {
    flex: 1;
    min-width: 0;
    font-size: var(--fs-meta);
  }
  .status {
    margin: 0.4rem 0 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
</style>
