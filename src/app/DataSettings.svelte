<script lang="ts">
  import {
    MIN_PASSWORD,
    backupFileName,
    collectBackup,
    encryptBackup,
    isEncryptedBackup,
    mergeBackup,
    plainExport,
    readBackup,
    type ImportSummary,
  } from '../data/backup';
  import { getDb } from '../data/db';
  import { hasPrivate } from '../data/private-store';
  import { eraseAll, getLastExport, isStorageProtected, markExported } from '../data/keep';
  import { OWNER_ID } from '../domain/profile';
  import { currentLang, t } from './i18n.svelte';
  import BackupImport from './BackupImport.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import PinPad from './PinPad.svelte';
  import RelaySettings from './RelaySettings.svelte';
  import { ownerHasPin, verifyPin } from './profile-state.svelte';
  import { session } from './session.svelte';
  import type { PinCheck } from '../data/profiles';

  const isOwner = $derived(session.profile.id === OWNER_ID);

  let password = $state('');
  let hasDiary = $state(false);
  let asking = $state(false);
  let diary = $state(false);
  let pad = $state<{ title: string; submit: (pin: string) => Promise<PinCheck> } | null>(null);
  let message = $state('');
  let failed = $state(false);

  let importText = $state('');
  let importName = $state('');
  let importPassword = $state('');
  let summary = $state<ImportSummary | null>(null);

  let lastExport = $state<number | undefined>();
  let protectedStore = $state(false);
  let wiping = $state(false);

  $effect(() => {
    if (isOwner) void getDb().then((db) => hasPrivate(db)).then((v) => (hasDiary = v)).catch(() => {});
    void getDb().then(getLastExport).then((v) => (lastExport = v)).catch(() => {});
    void isStorageProtected().then((v) => (protectedStore = v));
  });

  const lastExportText = $derived(
    lastExport === undefined
      ? t('data.last.none')
      : t('data.last').replace(
          '{date}',
          new Date(lastExport).toLocaleDateString(currentLang(), { day: 'numeric', month: 'long' }),
        ),
  );

  async function wipe(): Promise<void> {
    try {
      await eraseAll(await getDb());
      location.hash = '';
      location.reload();
    } catch {
      say(t('data.error'), true);
    }
  }

  async function exported(): Promise<void> {
    const now = Date.now();
    await markExported(await getDb(), now);
    lastExport = now;
  }

  function say(text: string, bad = false): void {
    message = text;
    failed = bad;
  }

  /** The owner's PIN guards moving data out and in; without a PIN the action runs at once. */
  function gate(action: () => Promise<void>): void {
    if (!isOwner || !ownerHasPin()) {
      void action();
      return;
    }
    pad = {
      title: t('data.pin'),
      submit: async (pin) => {
        const check = await verifyPin(OWNER_ID, pin);
        if (check.ok) void action();
        return check;
      },
    };
  }

  async function deliver(name: string, text: string): Promise<void> {
    const file = new File([text], name, { type: 'application/json' });
    if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        return;
      } catch {
        // Closed by the person, or the target refused: fall back to a download.
      }
    }
    const url = URL.createObjectURL(file);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function exportEncrypted(): Promise<void> {
    try {
      const data = await collectBackup(await getDb(), isOwner ? { private: diary } : { profileId: session.profile.id });
      await deliver(backupFileName(true), await encryptBackup(data, password));
      password = '';
      await exported();
      say(t('data.export.done'));
    } catch {
      say(t('data.error'), true);
    }
  }

  async function exportPlain(): Promise<void> {
    try {
      await deliver(backupFileName(false), plainExport(await collectBackup(await getDb(), { profileId: session.profile.id })));
      await exported();
      say(t('data.export.done'));
    } catch {
      say(t('data.error'), true);
    }
  }

</script>

<section class="block" data-testid="data-settings" aria-labelledby="data-title">
  <h3 id="data-title">{t('data.title')}</h3>
  <p class="muted">{isOwner ? t('data.hint.owner') : t('data.hint.own')}</p>
  <p class="muted" data-testid="data-last">{lastExportText} · {protectedStore ? t('data.kept') : t('data.kept.no')}</p>

  <label class="field">
    <span>{t('data.password')}</span>
    <input type="password" autocomplete="new-password" bind:value={password} data-testid="export-password" />
  </label>
  <p class="muted">{t('data.password.hint')}</p>

  {#if isOwner && hasDiary}
    <div class="row">
      <span>{t('data.diary')}</span>
      <LiquidToggle
        checked={diary || asking}
        label={t('data.diary')}
        onchange={(on) => {
          diary = false;
          asking = on;
        }}
      />
    </div>
    {#if asking}
      <div class="confirm" role="group" aria-label={t('data.diary')}>
        <p>{t('data.diary.confirm')}</p>
        <button
          type="button"
          class="btn"
          data-testid="diary-confirm"
          onclick={() => {
            diary = true;
            asking = false;
          }}>{t('data.diary.yes')}</button
        >
        <button type="button" class="btn" onclick={() => (asking = false)}>{t('data.cancel')}</button>
      </div>
    {/if}
  {/if}

  <div class="actions">
    <button
      type="button"
      class="btn"
      data-testid="export-encrypted"
      disabled={password.length < MIN_PASSWORD}
      onclick={() => gate(exportEncrypted)}>{t('data.export.encrypted')}</button
    >
    <button type="button" class="btn" data-testid="export-plain" onclick={() => gate(exportPlain)}>{t('data.export.plain')}</button>
  </div>

  {#if isOwner}
    <h4>{t('data.import.title')}</h4>
    <p class="muted">{t('data.import.hint')}</p>
    <BackupImport {gate} />
    <RelaySettings restore />
  {/if}

  {#if isOwner}
    <h4>{t('data.wipe.title')}</h4>
    <p class="muted">{t('data.wipe.hint')}</p>
    {#if wiping}
      <div class="confirm" role="group" aria-label={t('data.wipe.title')}>
        <p>{t('data.wipe.confirm')}</p>
        <button type="button" class="btn" data-testid="wipe-confirm" onclick={() => gate(wipe)}>{t('data.wipe.yes')}</button>
        <button type="button" class="btn" onclick={() => (wiping = false)}>{t('data.cancel')}</button>
      </div>
    {:else}
      <button type="button" class="btn" data-testid="wipe" onclick={() => (wiping = true)}>{t('data.wipe.title')}</button>
    {/if}
  {/if}

  {#if message}<p role={failed ? 'alert' : 'status'} class:bad={failed} data-testid="data-message">{message}</p>{/if}
</section>

{#if pad}
  {#key pad}
    <PinPad title={pad.title} lockOf={OWNER_ID} submit={pad.submit} onclose={() => (pad = null)} />
  {/key}
{/if}

<style>
  .block {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
    margin-top: 1.4rem;
  }
  h4 {
    margin: 0;
    font-weight: 600;
  }
  h4 {
    font-size: var(--fs-0);
    margin-top: 0.4rem;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .bad {
    color: var(--text);
    font-weight: 600;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    align-self: stretch;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    align-self: stretch;
  }
  .confirm,
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }
  .confirm p {
    flex-basis: 100%;
  }
</style>
