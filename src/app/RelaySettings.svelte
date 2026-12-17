<script lang="ts">
  import { onMount } from 'svelte';
  import { MIN_PASSWORD } from '../data/backup';
  import type { PinCheck } from '../data/profiles';
  import { OWNER_ID } from '../domain/profile';
  import { DEFAULT_RELAY_URL, cleanRelayUrl, typedRelayUrl } from '../sync/crypto';
  import {
    changeRelayPassword,
    cleanName,
    deleteRelayBackup,
    listVersions,
    logIn,
    onRelayBackedUp,
    relayBackUpNow,
    relayBackupStatus,
    restoreFromRelay,
    startRelayBackup,
    stopRelayBackup,
    type BackupVersion,
    type Login,
    type RelayBackupStatus,
  } from '../sync/relay-backup';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import PinPad from './PinPad.svelte';
  import { initProfiles, ownerHasPin, verifyPin } from './profile-state.svelte';
  import { loadRelay, relayConfig, relayOrNull, saveRelay } from './relay-state.svelte';
  import { activeId, session } from './session.svelte';

  interface Props {
    /** Restore mode: only the form that brings a relay backup onto this device. */
    restore?: boolean;
    /** A new device, whose untouched profiles take the backup's. */
    fresh?: boolean;
    /** Called after a restore. */
    ondone?: () => void;
  }
  let { restore = false, fresh = false, ondone }: Props = $props();

  const isOwner = $derived(session.profile.id === OWNER_ID);

  let address = $state('');
  /** Restore only: the person's own server instead of the default one. */
  let ownServer = $state(false);
  let status = $state('');
  let busy = $state(false);

  let backup = $state<RelayBackupStatus>({});
  /** The open backup form, if any. */
  let form = $state<'start' | 'change' | 'delete' | null>(null);
  let name = $state('');
  let password = $state('');
  let note = $state('');
  let failed = $state(false);
  let pad = $state<{ submit: (pin: string) => Promise<PinCheck> } | null>(null);

  let login = $state<Login | null>(null);
  let versions = $state<BackupVersion[]>([]);
  let chosen = $state<number | undefined>();

  const validName = $derived(cleanName(name) !== null);

  const timeText = (at: number): string =>
    new Date(at).toLocaleString(currentLang(), { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
  const sizeText = (bytes: number): string =>
    new Intl.NumberFormat(currentLang(), { style: 'unit', unit: 'kilobyte', maximumFractionDigits: 0 }).format(Math.max(1, bytes / 1024));
  const lastText = $derived(
    backup.at === undefined ? t('storage.backup.notYet') : t('storage.backup.last').replace('{time}', timeText(backup.at)),
  );

  const REASONS = ['login', 'taken', 'offline', 'busy', 'missing'] as const;
  function failure(reason: string): string {
    if (reason === 'invalid') return t('data.import.invalid');
    return (REASONS as readonly string[]).includes(reason) ? t(`relayBackup.${reason}` as MessageKey) : t('data.error');
  }

  function say(text: string, bad = false): void {
    note = text;
    failed = bad;
  }

  async function refresh(): Promise<void> {
    backup = await relayBackupStatus().catch(() => ({}));
  }

  onMount(() => {
    void loadRelay().then(() => (address = relayConfig.url));
    if (restore) return;
    void refresh();
    return onRelayBackedUp((at) => (backup = { ...backup, at }));
  });

  async function change(on: boolean): Promise<void> {
    status = '';
    if (!on) {
      // No call to the relay once it is off: the backup stops here, its keys are forgotten.
      await stopRelayBackup();
      await saveRelay(false, address);
      form = null;
      await refresh();
      return;
    }
    const url = cleanRelayUrl(address);
    if (!url) {
      status = t('relay.invalid');
      return;
    }
    busy = true;
    try {
      const health = await fetch(`${url}/healthz`).catch(() => null);
      if (!health?.ok) {
        status = t('relay.unreachable');
        return;
      }
      address = url;
      await saveRelay(true, url);
      const push = await relayOrNull()?.enablePush(activeId(), true).catch(() => 'denied' as const);
      status = `${t(`relay.push.${push ?? 'denied'}` as MessageKey)} ${t('relay.pairAgain')}`;
    } finally {
      busy = false;
    }
  }

  function open(which: typeof form): void {
    form = which;
    password = '';
    if (which === 'start') name = backup.name ?? '';
    say('');
  }

  /** The owner's PIN guards the backup's login, password, deletion and a restore. */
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

  async function begin(): Promise<void> {
    const login = cleanName(name);
    if (!login) return;
    const result = await startRelayBackup(relayConfig.url, login, password);
    if (result !== 'on') {
      say(failure(result), true);
      return;
    }
    // A backup that already existed under this name was merged in first.
    await initProfiles();
    form = null;
    password = '';
    await refresh();
  }

  async function newPassword(): Promise<void> {
    const result = await changeRelayPassword(password);
    if (result !== 'done' && result !== 'pending') {
      say(failure(result), true);
      return;
    }
    form = null;
    password = '';
    say(result === 'pending' ? t('storage.backup.notYet') : '');
    await refresh();
  }

  async function remove(): Promise<void> {
    const result = await deleteRelayBackup();
    if (result !== 'done') {
      say(failure(result), true);
      return;
    }
    form = null;
    say(t('relayBackup.deleted'));
    await refresh();
  }

  async function now(): Promise<void> {
    busy = true;
    try {
      say((await relayBackUpNow()) === 'wait' ? t('storage.backup.notYet') : '');
    } finally {
      busy = false;
    }
  }

  async function find(): Promise<void> {
    const url = ownServer ? typedRelayUrl(address) : DEFAULT_RELAY_URL;
    const who = cleanName(name);
    if (!url) {
      say(t('relay.invalid'), true);
      return;
    }
    if (!who) {
      say(t('relayBackup.login'), true);
      return;
    }
    const result = await logIn(url, who, password);
    if (!result.ok) {
      say(failure(result.reason), true);
      return;
    }
    versions = await listVersions(result);
    if (!versions.length) {
      say(failure('missing'), true);
      return;
    }
    address = url;
    login = result;
    chosen = versions[0]?.version;
    password = '';
    say('');
  }

  async function runRestore(): Promise<void> {
    if (!login) return;
    // The latest is fetched as such: a version uploaded since the list was shown is not missed; a plain copy of the login goes to IndexedDB.
    const result = await restoreFromRelay($state.snapshot(login), chosen === versions[0]?.version ? undefined : chosen, fresh);
    if (!result.ok) {
      say(failure(result.reason), true);
      return;
    }
    // Backing up goes on through this relay when the device used none.
    if (!relayConfig.enabled) await saveRelay(true, login.account.url);
    login = null;
    versions = [];
    await initProfiles();
    say(t('storage.restore.done'));
    ondone?.();
  }
</script>

{#if restore}
  <section class="relay" data-testid="relay-restore" aria-labelledby="relay-restore-title">
    <h3 id="relay-restore-title">{t('relayBackup.restore.title')}</h3>
    {#if login}
      <fieldset class="versions">
        <legend>{t('relayBackup.versions')}</legend>
        {#each versions as v, i (v.version)}
          <label class="version">
            <input type="radio" name="relay-version" value={v.version} bind:group={chosen} />
            <span>{timeText(v.at)} · {sizeText(v.size)}{#if i === 0} · {t('relayBackup.latest')}{/if}</span>
          </label>
        {/each}
      </fieldset>
      <button type="button" class="btn" disabled={busy} data-testid="relay-restore-run" onclick={() => gate(runRestore)}>
        {t('storage.restore.run')}
      </button>
    {:else}
      <form
        class="form"
        onsubmit={(e) => {
          e.preventDefault();
          gate(find);
        }}
      >
        <p class="muted">{t('relayBackup.restoreHint')}</p>
        <label class="field">
          {t('relayBackup.name')}
          <input bind:value={name} type="text" autocomplete="username" autocapitalize="none" spellcheck="false" data-testid="relay-backup-name" />
        </label>
        <label class="field">
          {t('relayBackup.password')}
          <input bind:value={password} type="password" autocomplete="current-password" data-testid="relay-backup-password" />
        </label>
        <div class="row">
          <span>{t('relay.own')}</span>
          <LiquidToggle checked={ownServer} label={t('relay.own')} onchange={(on) => {
              ownServer = on;
              if (on && !address) address = 'api.feeltuner.com';
            }} />
        </div>
        {#if ownServer}
          <label class="field">
            {t('relay.url')}
            <input bind:value={address} type="url" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://" data-testid="relay-restore-url" />
          </label>
        {/if}
        <button type="submit" class="btn" disabled={busy || (ownServer && !address) || !name || !password} data-testid="relay-restore-find">
          {t('relayBackup.find')}
        </button>
      </form>
    {/if}
    {#if note}<p role={failed ? 'alert' : 'status'} class:bad={failed} data-testid="relay-backup-message">{note}</p>{/if}
  </section>
{:else}
  <section class="relay glass-card" data-testid="relay-settings" aria-labelledby="relay-title">
    <div class="row">
      <h3 id="relay-title">{t('relay.title')}</h3>
      <LiquidToggle checked={relayConfig.enabled} label={t('relay.title')} disabled={busy} onchange={(on) => void change(on)} />
    </div>
    <p class="muted">{t('relay.body')}</p>
    <label class="field">
      {t('relay.url')}
      <input
        bind:value={address}
        type="url"
        inputmode="url"
        autocomplete="off"
        spellcheck="false"
        placeholder="https://"
        disabled={relayConfig.enabled}
        data-testid="relay-url"
      />
      <span class="muted">{t('relay.urlHint')}</span>
    </label>
    {#if status}<p class="status" role="status" data-testid="relay-status">{status}</p>{/if}

    {#if relayConfig.enabled && isOwner}
      <div class="backup" data-testid="relay-backup">
        <div class="row">
          <h4>{t('relayBackup.title')}</h4>
          <LiquidToggle
            checked={backup.name !== undefined || form === 'start'}
            label={t('relayBackup.title')}
            disabled={busy}
            onchange={(on) => (on ? open('start') : void stopRelayBackup().then(refresh).then(() => open(null)))}
          />
        </div>
        <p class="muted">{t('relayBackup.body')}</p>

        {#if backup.name !== undefined && form === null}
          <p data-testid="relay-backup-as">{t('relayBackup.as').replace('{name}', backup.name)}</p>
          {#if backup.stale}
            <p role="status">{t('relayBackup.stale')}</p>
            <button type="button" class="btn" disabled={busy} onclick={() => open('start')}>{t('relayBackup.relogin')}</button>
          {:else}
            <p class="muted" role="status" data-testid="relay-backup-last">{lastText}</p>
            <div class="buttons">
              <button type="button" class="btn" disabled={busy} data-testid="relay-backup-now" onclick={() => void now()}>
                {t('storage.backup.now')}
              </button>
              <button type="button" class="btn" disabled={busy} onclick={() => open('change')}>{t('storage.backup.change')}</button>
            </div>
          {/if}
          <button type="button" class="btn" disabled={busy} data-testid="relay-backup-delete" onclick={() => open('delete')}>
            {t('relayBackup.delete')}
          </button>
        {/if}

        {#if form === 'delete'}
          <div class="confirm" role="group" aria-label={t('relayBackup.delete')}>
            <p>{t('relayBackup.deleteConfirm')}</p>
            <div class="buttons">
              <button type="button" class="btn" disabled={busy} data-testid="relay-backup-delete-yes" onclick={() => gate(remove)}>
                {t('relayBackup.deleteYes')}
              </button>
              <button type="button" class="btn" onclick={() => open(null)}>{t('data.cancel')}</button>
            </div>
          </div>
        {:else if form}
          <form
            class="form"
            data-testid={`relay-backup-form-${form}`}
            onsubmit={(e) => {
              e.preventDefault();
              gate(form === 'start' ? begin : newPassword);
            }}
          >
            {#if form === 'start'}
              <label class="field">
                {t('relayBackup.name')}
                <input
                  bind:value={name}
                  type="text"
                  autocomplete="username"
                  autocapitalize="none"
                  spellcheck="false"
                  maxlength="32"
                  data-testid="relay-backup-name"
                />
                <span class="muted">{t('relayBackup.nameHint')}</span>
              </label>
            {/if}
            <label class="field">
              {t('relayBackup.password')}
              <input bind:value={password} type="password" autocomplete="new-password" data-testid="relay-backup-password" />
              <span class="muted">{t('relayBackup.lost')}</span>
            </label>
            <div class="buttons">
              <button
                type="submit"
                class="btn"
                data-testid="relay-backup-submit"
                disabled={busy || password.length < MIN_PASSWORD || (form === 'start' && !validName)}
              >
                {t(form === 'start' ? 'relayBackup.start' : 'storage.backup.save')}
              </button>
              <button type="button" class="btn" onclick={() => open(null)}>{t('data.cancel')}</button>
            </div>
          </form>
        {/if}
        {#if note}<p role={failed ? 'alert' : 'status'} class:bad={failed} data-testid="relay-backup-message">{note}</p>{/if}
      </div>
    {/if}
  </section>
{/if}

{#if pad}
  {#key pad}
    <PinPad title={t('data.pin')} lockOf={OWNER_ID} submit={pad.submit} onclose={() => (pad = null)} />
  {/key}
{/if}

<style>
  .relay {
    margin-top: 1rem;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    max-width: 36rem;
  }
  .backup,
  .form,
  .confirm {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .backup {
    margin-top: 0.4rem;
    padding-top: 0.8rem;
    border-top: 1px solid rgb(255 255 255 / 0.12);
  }
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
  }
  .buttons {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
  h4 {
    margin: 0;
    font-weight: 600;
  }
  h4 {
    font-size: var(--fs-0);
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .status {
    font-size: var(--fs-0);
    color: var(--c-calm);
  }
  .bad {
    font-weight: 600;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  input:disabled {
    opacity: 0.6;
  }
  .versions {
    margin: 0;
    padding: 0;
    border: 0;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  legend {
    font-size: var(--fs-0);
    color: var(--text-dim);
    margin-bottom: 0.3rem;
  }
  .version {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    min-height: 2.75rem;
  }
</style>
