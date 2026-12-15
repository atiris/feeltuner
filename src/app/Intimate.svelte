<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { deleteIntimate, listIntimate, saveIntimate, wipeIntimate } from '../data/intimate';
  import {
    INTIMATE_SCALES,
    RATING_MAX,
    RATING_MIN,
    blankIntimate,
    clampRating,
    type IntimateEntry,
  } from '../domain/intimate';
  import { OWNER_ID } from '../domain/profile';
  import { dock } from './dock-state.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import { diary, lockDiary, unlockDiary } from './intimate-state.svelte';
  import PinPad from './PinPad.svelte';
  import { ownerHasPin } from './profile-state.svelte';
  import { routeHref } from './routes';
  import { session } from './session.svelte';

  /** Only the owner with a PIN, outside kid mode, may open the diary. */
  const allowed = $derived(session.profile.id === OWNER_ID && ownerHasPin() && !dock.kids);

  let entries = $state<IntimateEntry[]>([]);
  let draft = $state<IntimateEntry | null>(null);
  let asking = $state(false);
  let confirmWipe = $state(false);
  let error = $state(false);

  async function load(key: CryptoKey): Promise<void> {
    entries = await listIntimate(await getDb(), key);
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

  async function remove(id: string): Promise<void> {
    if (!diary.key) return;
    await deleteIntimate(await getDb(), id);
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
        {#each INTIMATE_SCALES as s (s)}
          <label class="scale">
            <span>{label(s)}: {draft[s]}/{RATING_MAX}</span>
            <input type="range" min={RATING_MIN} max={RATING_MAX} step="1" bind:value={draft[s]} data-scale={s} />
          </label>
        {/each}
        <label class="note">
          {t('tune.note.label')}
          <textarea bind:value={draft.note} rows="4" maxlength="2000"></textarea>
        </label>
        {#if error}<p class="error" role="alert">{t('tune.error.save')}</p>{/if}
        <div class="actions">
          <button type="submit" class="btn">{t('entry.save')}</button>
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
            <span class="muted">
              {label('closeness')} {e.closeness}/{RATING_MAX} - {label('desire')} {e.desire}/{RATING_MAX}
            </span>
            {#if e.note}<p>{e.note}</p>{/if}
            <button type="button" class="btn soft danger" onclick={() => void remove(e.id)}>{t('entry.delete')}</button>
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
  <PinPad title={t('intimate.pin')} submit={unlockDiary} onclose={padClosed} />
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
  .scale,
  .note {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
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
