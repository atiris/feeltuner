<script lang="ts">
  import { isEncryptedBackup, mergeBackup, readBackup, type ImportSummary } from '../data/backup';
  import { getDb } from '../data/db';
  import { t } from './i18n.svelte';
  import { initProfiles } from './profile-state.svelte';

  /** Merges a backup file into this device; `gate` lets the caller put a PIN in front of the merge. */
  let {
    gate = (action: () => Promise<void>) => void action(),
    ondone,
    file: given,
  }: { gate?: (action: () => Promise<void>) => void; ondone?: () => void; file?: File } = $props();

  let text = $state('');
  let name = $state('');
  let password = $state('');
  let summary = $state<ImportSummary | null>(null);
  let message = $state('');

  async function load(file: File | undefined): Promise<void> {
    summary = null;
    message = '';
    password = '';
    name = file?.name ?? '';
    text = file ? await file.text() : '';
  }

  async function pick(e: Event): Promise<void> {
    const input = e.currentTarget as HTMLInputElement;
    await load(input.files?.[0]);
    // Clear the picker so choosing the same file again fires a change.
    input.value = '';
  }

  // A file chosen before this view opened (the welcome's own picker).
  $effect(() => void load(given));

  async function run(): Promise<void> {
    const read = await readBackup(text, password);
    if (!read.ok) {
      message = read.reason === 'password' ? t('data.import.password') : t('data.import.invalid');
      return;
    }
    try {
      summary = await mergeBackup(await getDb(), read.data);
      text = '';
      password = '';
      message = '';
      await initProfiles();
      ondone?.();
    } catch {
      message = t('data.error');
    }
  }
</script>

<div class="import">
  <label class="btn file">
    {name || t('data.import.choose')}
    <input type="file" accept=".ftbackup,.json,application/json" data-testid="import-file" onchange={(e) => void pick(e)} />
  </label>
  {#if text && isEncryptedBackup(text)}
    <label class="field">
      <span>{t('data.password')}</span>
      <input type="password" autocomplete="off" bind:value={password} data-testid="import-password" />
    </label>
  {/if}
  {#if text}
    <button type="button" class="btn" data-testid="import-run" onclick={() => gate(run)}>{t('data.import.run')}</button>
  {/if}
  {#if summary}
    <p data-testid="import-summary" role="status">
      {t('data.import.added')} {summary.added} · {t('data.import.updated')} {summary.updated} · {t('data.import.skipped')} {summary.skipped}
      {#if summary.diary === 'imported'}· {t('data.import.diary')}{:else if summary.diary === 'skipped'}· {t('data.import.diarySkipped')}{/if}
    </p>
  {/if}
  {#if message}<p role="alert" class="bad" data-testid="import-message">{message}</p>{/if}
</div>

<style>
  .import {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .bad {
    color: var(--text);
    font-weight: 600;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-meta);
    align-self: stretch;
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
