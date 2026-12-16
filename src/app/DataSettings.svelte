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
  import LiquidToggle from './LiquidToggle.svelte';
  import PinPad from './PinPad.svelte';
  import RelaySettings from './RelaySettings.svelte';
  import { initProfiles, ownerHasPin, verifyPin } from './profile-state.svelte';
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

  async function pick(e: Event): Promise<void> {
    const input = e.currentTarget as HTMLInputElement;
    const file = input.files?.[0];
    summary = null;
    importPassword = '';
    importName = file?.name ?? '';
    importText = file ? await file.text() : '';
    // Clear the picker so choosing the same file again fires a change.
    input.value = '';
  }

  async function runImport(): Promise<void> {
    const read = await readBackup(importText, importPassword);
    if (!read.ok) {
      say(read.reason === 'password' ? t('data.import.password') : t('data.import.invalid'), true);
      return;
    }
    try {
      summary = await mergeBackup(await getDb(), read.data);
      importText = '';
      importPassword = '';
      await initProfiles();
      say('');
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
        <button type="button" class="btn soft" onclick={() => (asking = false)}>{t('data.cancel')}</button>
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
    <button type="button" class="btn soft" data-testid="export-plain" onclick={() => gate(exportPlain)}>{t('data.export.plain')}</button>
  </div>

  {#if isOwner}
    <h4>{t('data.import.title')}</h4>
    <p class="muted">{t('data.import.hint')}</p>
    <label class="btn soft file">
      {importName || t('data.import.choose')}
      <input type="file" accept=".ftbackup,.json,application/json" data-testid="import-file" onchange={(e) => void pick(e)} />
    </label>
    {#if importText && isEncryptedBackup(importText)}
      <label class="field">
        <span>{t('data.password')}</span>
        <input type="password" autocomplete="off" bind:value={importPassword} data-testid="import-password" />
      </label>
    {/if}
    {#if importText}
      <button type="button" class="btn" data-testid="import-run" onclick={() => gate(runImport)}>{t('data.import.run')}</button>
    {/if}
    {#if summary}
      <p data-testid="import-summary" role="status">
        {t('data.import.added')} {summary.added} · {t('data.import.updated')} {summary.updated} · {t('data.import.skipped')} {summary.skipped}
        {#if summary.diary === 'imported'}· {t('data.import.diary')}{:else if summary.diary === 'skipped'}· {t('data.import.diarySkipped')}{/if}
      </p>
    {/if}
    <RelaySettings restore />
  {/if}

  {#if isOwner}
    <h4>{t('data.wipe.title')}</h4>
    <p class="muted">{t('data.wipe.hint')}</p>
    {#if wiping}
      <div class="confirm" role="group" aria-label={t('data.wipe.title')}>
        <p>{t('data.wipe.confirm')}</p>
        <button type="button" class="btn" data-testid="wipe-confirm" onclick={() => gate(wipe)}>{t('data.wipe.yes')}</button>
        <button type="button" class="btn soft" onclick={() => (wiping = false)}>{t('data.cancel')}</button>
      </div>
    {:else}
      <button type="button" class="btn soft" data-testid="wipe" onclick={() => (wiping = true)}>{t('data.wipe.title')}</button>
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
  h3,
  h4 {
    margin: 0;
    font-weight: 600;
  }
  h3 {
    font-size: var(--fs-1);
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
  input[type='password'] {
    min-height: 2.75rem;
    padding: 0 0.8rem;
    font: inherit;
    color: var(--text);
    border-radius: 0.8rem;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: rgb(255 255 255 / 0.08);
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
  .btn {
    display: inline-flex;
    align-items: center;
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
    background: transparent;
  }
  .btn:disabled {
    opacity: 0.5;
    cursor: default;
  }
  .file {
    position: relative;
    align-self: flex-start;
  }
  .file:focus-within {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .file input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
</style>
