<script module lang="ts">
  import type { StorageErrorKind } from '../storage';
  import { startBackupSync } from '../storage/backup-sync';

  /** What a finished redirect reported, shown once on the section; set at boot by `main.ts`. */
  export const redirectResult: { error?: StorageErrorKind } = $state({});

  // `main.ts` imports this module at boot: the automatic backup starts with the app.
  startBackupSync();
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { MIN_PASSWORD } from '../data/backup';
  import type { PinCheck } from '../data/profiles';
  import { OWNER_ID } from '../domain/profile';
  import { storageProviders, type ProviderId, type RestoreState } from '../storage';
  import {
    backUpNow,
    backupStatus,
    changeBackupPassword,
    onBackedUp,
    restoreFromStorage,
    startBackup,
    stopBackup,
    type BackupStatus,
    type FetchFailure,
  } from '../storage/backup-sync';
  import HelpLink from './HelpLink.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import PinPad from './PinPad.svelte';
  import { initProfiles, ownerHasPin, verifyPin } from './profile-state.svelte';

  interface Props {
    /** First-run mode: connect, then restore the backup onto this new device. */
    restore?: boolean;
    /** Called after a first-run restore. */
    ondone?: () => void;
  }
  let { restore = false, ondone }: Props = $props();

  /** Where the person returns after the provider's consent page: the welcome resumes the restore. */
  const returnTo = $derived(restore ? '#/' : '#/settings/data');

  const providers = storageProviders();

  let current = $state<{ id: ProviderId; state: Exclude<RestoreState, 'none'>; account?: string } | null>(null);
  let error = $state<StorageErrorKind | undefined>(redirectResult.error);
  let busy = $state(false);
  let backup = $state<BackupStatus>({ on: false });
  /** The open password form, if any. */
  let form = $state<'start' | 'change' | 'restore' | null>(null);
  /** The first-run mode always shows the restore form. */
  const shown = $derived(restore ? 'restore' : form);
  let password = $state('');
  /** The storage holds a backup with another password; starting replaces it. */
  let other = $state(false);
  let note = $state('');
  let failed = $state(false);
  let pad = $state<{ submit: (pin: string) => Promise<PinCheck> } | null>(null);

  const name = (id: ProviderId): string => t(`storage.provider.${id}` as MessageKey);
  const errorText = (kind: StorageErrorKind): string =>
    t(`storage.error.${kind === 'auth' || kind === 'offline' ? kind : 'other'}` as MessageKey);

  const lastText = $derived(
    backup.at === undefined
      ? t('storage.backup.notYet')
      : t('storage.backup.last').replace(
          '{time}',
          new Date(backup.at).toLocaleString(currentLang(), { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }),
        ),
  );

  async function refresh(): Promise<void> {
    current = null;
    backup = await backupStatus().catch(() => ({ on: false }));
    for (const p of providers) {
      const state = await p.restore().catch(() => 'none' as const);
      if (state === 'none') continue;
      current = { id: p.id, state, account: await p.account().catch(() => undefined) };
      return;
    }
  }

  function say(text: string, bad = false): void {
    note = text;
    failed = bad;
  }

  function open(which: typeof form): void {
    form = which;
    password = '';
    other = false;
    say('');
  }

  /** The owner's PIN guards turning the backup on, a new password and a restore. */
  function gate(action: () => Promise<void>): void {
    const run = async (): Promise<void> => {
      busy = true;
      try {
        await action();
      } catch {
        say(t('data.error'), true);
      } finally {
        busy = false;
      }
    };
    if (!ownerHasPin()) {
      void run();
      return;
    }
    pad = {
      submit: async (pin) => {
        const check = await verifyPin(OWNER_ID, pin);
        if (check.ok) void run();
        return check;
      },
    };
  }

  async function connect(id: ProviderId): Promise<void> {
    error = undefined;
    busy = true;
    try {
      await providers.find((p) => p.id === id)?.connect(returnTo);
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
      await stopBackup();
      await providers.find((p) => p.id === current!.id)?.disconnect();
    } catch {
      // Forgetting the tokens is local; a revoke that failed leaves nothing to show.
    } finally {
      busy = false;
      form = null;
      await refresh();
    }
  }

  async function begin(replace: boolean): Promise<void> {
    const result = await startBackup(password, replace);
    if (result === 'other') {
      other = true;
      return;
    }
    if (result !== 'on') {
      say(errorText(result), true);
      return;
    }
    // A backup that opened with this password was merged in first.
    await initProfiles();
    form = null;
    password = '';
    other = false;
    await refresh();
  }

  async function newPassword(): Promise<void> {
    const outcome = await changeBackupPassword(password);
    form = null;
    password = '';
    say(outcome === 'wait' ? t('storage.backup.notYet') : '');
    await refresh();
  }

  function failure(reason: FetchFailure['reason']): string {
    if (reason === 'password') return t('storage.restore.password');
    if (reason === 'missing') return t('storage.restore.missing');
    if (reason === 'invalid') return t('data.import.invalid');
    return errorText(reason);
  }

  async function runRestore(): Promise<void> {
    const result = await restoreFromStorage(password, restore);
    if (!result.ok) {
      say(failure(result.reason), true);
      return;
    }
    password = '';
    if (restore) {
      ondone?.();
      return;
    }
    await initProfiles();
    form = null;
    say(t('storage.restore.done'));
    await refresh();
  }

  async function now(): Promise<void> {
    say((await backUpNow()) === 'wait' ? t('storage.backup.notYet') : '');
  }

  function toggle(on: boolean): void {
    if (on) {
      open('start');
      return;
    }
    form = null;
    void stopBackup().then(refresh);
  }

  onMount(() => {
    void refresh();
    return onBackedUp((at) => (backup = { ...backup, at }));
  });
</script>

<section class="storage" data-testid="storage-settings" aria-labelledby="storage-title">
  <h3 id="storage-title">{t(restore ? 'storage.restore' : 'storage.title')}<HelpLink topic="storage" /></h3>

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

    {#if !restore}
      <div class="row">
        <span>{t('storage.backup')}</span>
        <LiquidToggle checked={backup.on || form === 'start'} label={t('storage.backup')} disabled={busy} onchange={toggle} />
      </div>
      {#if backup.on}
        <p class="muted" role="status" data-testid="storage-last">{lastText}</p>
        <div class="buttons">
          <button type="button" class="btn" disabled={busy} data-testid="storage-backup-now" onclick={() => void now()}>
            {t('storage.backup.now')}
          </button>
          <button type="button" class="btn soft" disabled={busy} onclick={() => open('change')}>{t('storage.backup.change')}</button>
        </div>
      {/if}
    {/if}

    {#if shown}
      <form
        class="form"
        data-testid={`storage-form-${shown}`}
        onsubmit={(e) => {
          e.preventDefault();
          if (shown === 'start') gate(() => begin(other));
          else if (shown === 'change') gate(newPassword);
          else gate(runRestore);
        }}
      >
        {#if shown === 'restore'}<p class="muted">{t('storage.restore.hint')}</p>{/if}
        <label class="field">
          <span>{t('storage.backup.password')}</span>
          <input
            type="password"
            autocomplete={shown === 'restore' ? 'current-password' : 'new-password'}
            bind:value={password}
            oninput={() => (other = false)}
            data-testid="storage-password"
          />
        </label>
        {#if shown !== 'restore'}<p class="muted">{t('storage.backup.hint')}</p>{/if}
        {#if other}<p role="status" data-testid="storage-other">{t('storage.backup.other')}</p>{/if}
        <div class="buttons">
          <button type="submit" class="btn" data-testid="storage-submit" disabled={busy || password.length < (shown === 'restore' ? 1 : MIN_PASSWORD)}>
            {t(
              shown === 'restore'
                ? 'storage.restore.run'
                : shown === 'change'
                  ? 'storage.backup.save'
                  : other
                    ? 'storage.backup.replace'
                    : 'storage.backup.start',
            )}
          </button>
          {#if !restore}<button type="button" class="btn soft" onclick={() => open(null)}>{t('data.cancel')}</button>{/if}
        </div>
      </form>
    {:else if !restore}
      <button type="button" class="btn soft" disabled={busy} data-testid="storage-restore" onclick={() => open('restore')}>
        {t('storage.restore')}
      </button>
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

  {#if error}<p class="muted" role="status" data-testid="storage-error">{errorText(error)}</p>{/if}
  {#if note}<p role={failed ? 'alert' : 'status'} class:bad={failed} data-testid="storage-message">{note}</p>{/if}
</section>

{#if pad}
  {#key pad}
    <PinPad title={t('data.pin')} lockOf={OWNER_ID} submit={pad.submit} onclose={() => (pad = null)} />
  {/key}
{/if}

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
  .bad {
    font-weight: 600;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .form {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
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
  .btn {
    align-self: flex-start;
  }
</style>
