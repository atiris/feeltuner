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
    } else if (wasLocked) void load().catch(() => (items = []));
    wasLocked = locked;
  });

  const when = (time: number): string =>
    new Date(time).toLocaleString(currentLang(), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

  function text(item: Item): string {
    if (item.record === 'partner') {
      const parts = [
        item.miss.length ? `${t('people.recordMiss')}: ${item.miss.map((n) => msg(`relneed.${n}`)).join(', ')}` : '',
        item.give.length ? `${t('people.recordGive')}: ${item.give.map((n) => msg(`relneed.${n}`)).join(', ')}` : '',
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

  async function remove(item: Item): Promise<void> {
    await deletePrivate(await getDb(), item.id);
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
  <section class="private" data-testid="private-records">
    <button type="button" class="head" aria-expanded={open} data-role="private-toggle" onclick={() => (open = !open)}>
      {t('private.title')} ({items.length})
    </button>
    {#if open}
      <ul>
        {#each items as item (item.id)}
          <li data-record={item.record} data-id={item.id}>
            <span class="text"><b>{when(item.time)}</b> {text(item) || t('journal.record.empty')}</span>
            {#each peers as peer (peer.id)}
              <button type="button" class="act" data-role="private-share" onclick={() => void share(item, peer)}>
                {peers.length > 1 ? `${t('private.share')} · ${peer.name}` : t('private.share')}
              </button>
            {/each}
            <button type="button" class="act" data-role="private-delete" aria-label={t('journal.record.remove')} onclick={() => void remove(item)}>×</button>
          </li>
        {/each}
      </ul>
      {#if status}<p class="status" role="status">{status}</p>{/if}
    {/if}
  </section>
{/if}

<style>
  .private {
    margin: 0 0 0.75rem;
  }
  .head,
  .act {
    min-height: 2.75rem;
    padding: 0 0.85rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 999px;
    background: none;
    cursor: pointer;
  }
  ul {
    margin: 0.5rem 0 0;
    padding: 0;
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  li {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .text {
    flex: 1;
    min-width: 0;
    font-size: var(--fs-0);
  }
  .status {
    margin: 0.4rem 0 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  button:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
