<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { deleteIntimate, listIntimate, saveIntimate, wipeIntimate } from '../data/intimate';
  import { listPeers, type Peer } from '../data/peers';
  import DropScale from './DropScale.svelte';
  import { adapter } from './relay-state.svelte';
  import { reachable } from './share-out';
  import { activeId } from './session.svelte';
  import {
    INTIMATE_ACTIVITIES,
    INTIMATE_SCALES,
    RATING_MAX,
    blankIntimate,
    clampRating,
    type IntimateEntry,
  } from '../domain/intimate';
  import { OWNER_ID } from '../domain/profile';
  import { dock } from './dock-state.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import NoteCount from './NoteCount.svelte';
  import { NOTE_MAX } from '../domain/entry';
  import { diary, lockDiary, unlockDiary } from './intimate-state.svelte';
  import PinPad from './PinPad.svelte';
  import { ownerHasPin } from './profile-state.svelte';
  import { routeHref } from './routes';
  import { session } from './session.svelte';

  /** Before/after pairs sit side by side, the rest follow in pairs. */
  const SCALE_ROWS = [
    ['moodBefore', 'moodAfter'],
    ['energyBefore', 'energyAfter'],
    ['closeness', 'desire'],
    ['tiredness', 'stress'],
  ] as const;

  /** Only the owner with a PIN, outside kid mode, may open the diary. */
  const allowed = $derived(session.profile.id === OWNER_ID && ownerHasPin() && !dock.kids);

  let entries = $state<IntimateEntry[]>([]);
  let draft = $state<IntimateEntry | null>(null);
  let asking = $state(false);
  let confirmWipe = $state(false);
  let confirmId = $state<string | null>(null);
  let error = $state(false);

  /** The entry whose share list is open, the paired people it can go to, and who got which entry. */
  let sharing = $state<string | null>(null);
  let chosen = $state<Peer | null>(null);
  let sending = $state(false);
  let sharePeers = $state<Peer[]>([]);
  const shared = $state<Record<string, string>>({});

  async function load(key: CryptoKey): Promise<void> {
    const db = await getDb();
    entries = await listIntimate(db, key);
    sharePeers = (await listPeers(db, activeId())).filter(reachable);
  }

  onMount(() => {
    if (allowed && !diary.key) asking = true;
  });
  onDestroy(lockDiary);

  $effect(() => {
    const key = diary.key;
    if (key) void load(key).catch(() => (error = true));
    else entries = [];
  });

  function padClosed(): void {
    asking = false;
    if (!diary.key) location.hash = routeHref('settings');
  }

  const fresh = (): IntimateEntry => blankIntimate(crypto.randomUUID(), Date.now());

  async function save(): Promise<void> {
    if (!draft || !diary.key) return;
    error = false;
    const entry = { ...$state.snapshot(draft), note: draft.note.trim() };
    for (const s of INTIMATE_SCALES) entry[s] = clampRating(entry[s]);
    try {
      await saveIntimate(await getDb(), diary.key, entry);
      draft = null;
      await load(diary.key);
    } catch {
      error = true;
    }
  }

  /** Sends one entry's note, closeness and desire sealed to one person; nothing else of the diary leaves. */
  async function share(entry: IntimateEntry, peer: Peer): Promise<void> {
    if (sending) return;
    sending = true;
    error = false;
    try {
      const sent = await adapter().sendTalk(activeId(), $state.snapshot(peer), {
        type: 'note',
        text: entry.note,
        closeness: entry.closeness,
        desire: entry.desire,
      });
      if (!sent) throw new Error('not sent');
      shared[entry.id] = peer.name;
      sharing = null;
      chosen = null;
    } catch {
      error = true;
    } finally {
      sending = false;
    }
  }

  async function remove(id: string): Promise<void> {
    if (!diary.key) return;
    await deleteIntimate(await getDb(), id);
    confirmId = null;
    await load(diary.key);
  }

  async function wipe(): Promise<void> {
    await wipeIntimate(await getDb());
    lockDiary();
    location.hash = routeHref('settings');
  }

  const when = (time: number): string =>
    new Date(time).toLocaleString(currentLang(), { dateStyle: 'medium', timeStyle: 'short' });
  const label = (s: string): string => t(`intimate.scale.${s}` as MessageKey);
</script>

{#if !allowed}
  <p class="muted" data-testid="intimate-denied">{t('intimate.denied')}</p>
{:else if diary.key}
  <section class="diary" data-testid="intimate">
    <p class="muted">{t('intimate.privacy')}</p>
    {#if draft}
      <form
        onsubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <h3>{when(draft.time)}</h3>
        <div class="scales">
          {#each SCALE_ROWS as row (row[0])}
            <div class="row">
              {#each row as s (s)}
                <DropScale bind:value={draft[s]} label={label(s)} scale={s} />
              {/each}
            </div>
          {/each}
        </div>
        <div class="activity" role="group" aria-label={t('intimate.activity')}>
          <span class="muted">{t('intimate.activity')}</span>
          {#each INTIMATE_ACTIVITIES as a (a)}
            <button
              type="button"
              class="btn soft"
              data-activity={a}
              aria-pressed={draft.activity === a}
              onclick={() => (draft!.activity = draft!.activity === a ? undefined : a)}
            >{t(`intimate.activity.${a}` as MessageKey)}</button>
          {/each}
        </div>
        <label class="note">
          {t('tune.note.label')}
          <textarea bind:value={draft.note} rows="4" maxlength={NOTE_MAX}></textarea>
          <NoteCount text={draft.note} />
        </label>
        {#if error}<p class="error" role="alert">{t('tune.error.save')}</p>{/if}
        <div class="actions">
          <button type="submit" class="btn">{t(entries.some((e) => e.id === draft?.id) ? 'entry.save' : 'intimate.save')}</button>
          <button type="button" class="btn soft" onclick={() => (draft = null)}>{t('pin.cancel')}</button>
        </div>
      </form>
    {:else}
      <div class="actions">
        <button type="button" class="btn" data-testid="intimate-new" onclick={() => (draft = fresh())}>
          {t('intimate.new')}
        </button>
        <button type="button" class="btn soft" onclick={lockDiary}>{t('intimate.lock')}</button>
      </div>
      {#if error}<p class="error" role="alert">{t('tune.error.save')}</p>{/if}
      {#if !entries.length}<p class="muted">{t('intimate.empty')}</p>{/if}
      <ul class="list">
        {#each entries as e (e.id)}
          <li data-intimate={e.id}>
            <strong>{when(e.time)}</strong>
            <span class="glance" aria-label={`${label('closeness')} ${e.closeness}/${RATING_MAX}, ${label('desire')} ${e.desire}/${RATING_MAX}`}>
              {#each ['closeness', 'desire'] as s (s)}
                <span class="mini" style:--s={`${0.5 + e[s as 'closeness' | 'desire'] * 0.22}rem`} data-glance={s}></span>
              {/each}
            </span>
            {#if e.activity}<span class="muted">{t(`intimate.activity.${e.activity}` as MessageKey)}</span>{/if}
            {#if e.note}<p>{e.note}</p>{/if}
            {#if sharing === e.id}
              <div class="actions" role="group" aria-label={t('intimate.shareWith')} data-testid="intimate-share-to">
                <span class="muted">{t('intimate.shareWith')}</span>
                {#each sharePeers as p (p.id)}
                  <button type="button" class="btn" aria-pressed={chosen?.id === p.id} data-peer={p.name} onclick={() => (chosen = p)}>{p.name}</button>
                {/each}
                {#if chosen}
                  <button type="button" class="btn" data-testid="intimate-send" disabled={sending} onclick={() => void share(e, chosen!)}>
                    {t('intimate.sendTo').replace('{name}', chosen.name)}
                  </button>
                {/if}
                <button type="button" class="btn soft" onclick={() => ((sharing = null), (chosen = null))}>{t('pin.cancel')}</button>
              </div>
              <p class="muted">{t('intimate.shareHint')}</p>
            {/if}
            {#if shared[e.id]}<p class="muted" role="status">{t('intimate.shared').replace('{name}', shared[e.id] ?? '')}</p>{/if}
            <div class="actions">
              {#if sharePeers.length && e.note}
                <button type="button" class="btn soft" data-testid="intimate-share" onclick={() => (sharing = e.id)}>{t('intimate.share')}</button>
              {/if}
              <button type="button" class="btn soft" data-testid="intimate-edit" onclick={() => (draft = structuredClone($state.snapshot(e)))}>{t('intimate.edit')}</button>
              {#if confirmId === e.id}
                <span class="muted">{t('intimate.deleteConfirm')}</span>
                <button type="button" class="btn soft danger" onclick={() => void remove(e.id)}>{t('intimate.wipeYes')}</button>
                <button type="button" class="btn soft" onclick={() => (confirmId = null)}>{t('pin.cancel')}</button>
              {:else}
                <button type="button" class="btn soft danger" onclick={() => (confirmId = e.id)}>{t('entry.delete')}</button>
              {/if}
            </div>
          </li>
        {/each}
      </ul>
      <div class="actions">
        {#if confirmWipe}
          <span class="muted">{t('intimate.wipeConfirm')}</span>
          <button type="button" class="btn soft danger" onclick={() => void wipe()}>{t('intimate.wipeYes')}</button>
          <button type="button" class="btn soft" onclick={() => (confirmWipe = false)}>{t('pin.cancel')}</button>
        {:else}
          <button type="button" class="btn soft danger" onclick={() => (confirmWipe = true)}>{t('intimate.wipe')}</button>
        {/if}
      </div>
    {/if}
  </section>
{:else if !asking}
  <button type="button" class="btn" onclick={() => (asking = true)}>{t('intimate.unlock')}</button>
{/if}

{#if asking}
  <PinPad title={t('intimate.pin')} lockOf={OWNER_ID} submit={unlockDiary} onclose={padClosed} />
{/if}

<style>
  .diary,
  form {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  h3,
  p {
    margin: 0;
  }
  p {
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .error {
    color: var(--c-threat);
  }
  .note {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .scales {
    display: grid;
    gap: 0.4rem 1.5rem;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 0.5rem;
  }
  .activity {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .activity .btn[aria-pressed='true'] {
    background: rgb(255 255 255 / 0.16);
    border-color: var(--c-calm);
  }
  .activity .muted {
    flex-basis: 100%;
  }
  .glance {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .mini {
    width: var(--s);
    height: var(--s);
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.5), var(--c-calm) 70%);
  }
  .mini[data-glance='desire'] {
    background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.5), var(--c-connection) 70%);
  }
  @media (min-width: 900px) {
    form {
      display: grid;
      grid-template-columns: 1fr 1fr;
      align-items: start;
      gap: 0.7rem 2rem;
    }
    form h3,
    form .actions,
    form .error {
      grid-column: 1 / -1;
    }
  }
  textarea {
    font: inherit;
    color: var(--text);
    padding: 0.6rem 0.8rem;
    border-radius: 0.9rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  li {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.25rem;
  }
  .btn {
    min-height: 2.75rem;
    padding: 0 1rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: rgb(255 255 255 / 0.1);
    cursor: pointer;
  }
  .btn.soft {
    background: none;
    border-color: rgb(255 255 255 / 0.18);
  }
  .btn.danger {
    color: var(--c-threat);
  }
</style>
