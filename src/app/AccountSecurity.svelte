<script lang="ts">
  import { onMount } from 'svelte';
  import { DEFAULT_LOCK_MINUTES, LOCK_MINUTES } from '../domain/profile';
  import { DEFAULT_RELAY_URL } from '../sync/crypto';
  import { fetchPlans, type Plan } from '../sync/plans';
  import { cleanName, relayBackupStatus } from '../sync/relay-backup';
  import { ICON } from './icons';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import { ACCOUNT_PORTAL, firstRun, leaveForRegistration } from './first-run.svelte';
  import { changePin, choosePin, removePin, type Pad } from './pin-flows';
  import { chooseLockMinutes } from './profile-state.svelte';
  import { signInAccount, signOutAccount } from './relay-state.svelte';
  import { session } from './session.svelte';
  import PinPad from './PinPad.svelte';

  /** The account signed in on this device, if any; undefined until read. */
  let account = $state<string | null | undefined>();
  /** The mode the switch shows: the signed-in account, or the panel the person opened. */
  let registered = $state(false);
  /** Asked of the relay only once the person opens the account panel: local mode makes no external call. */
  let plans = $state<Plan[] | null>(null);
  /** Back from the portal with a new account: its name waits in the sign-in. */
  const back = firstRun.open ? null : firstRun.returned;
  let login = $state(back?.kind === 'signin' ? back.name : '');
  let password = $state('');
  let busy = $state(false);
  let note = $state('');
  let leaving = $state(false);
  let pad = $state<Pad | null>(null);

  onMount(() => {
    if (back) firstRun.returned = null;
    if (back?.kind === 'signin') registered = true;
    void relayBackupStatus()
      .then((s) => (account = s.name ?? null))
      .catch(() => (account = null));
  });

  $effect(() => {
    if (account === null && registered && !plans) {
      plans = [];
      void fetchPlans(DEFAULT_RELAY_URL).then((p) => (plans = p));
    }
  });

  const ADDS = ['firstrun.account.share', 'firstrun.account.remind', 'firstrun.account.sync', 'firstrun.account.backup'] as const satisfies readonly MessageKey[];

  const price = (p: Plan): string =>
    t(p.months === 1 ? 'me.account.perMonth' : 'me.account.perMonths')
      .replace('{price}', new Intl.NumberFormat(currentLang(), { style: 'currency', currency: p.currency }).format(p.priceCents / 100))
      .replace('{n}', String(p.months));
  const prices = $derived((plans ?? []).map(price).join(', '));

  function pick(on: boolean): void {
    note = '';
    if (account && !on) leaving = true;
    else registered = on;
  }

  async function signIn(): Promise<void> {
    const who = cleanName(login);
    if (!who) {
      note = t('relayBackup.login');
      return;
    }
    busy = true;
    note = '';
    try {
      const result = await signInAccount(who, password);
      if (result !== 'on') {
        note = result === 'error' ? t('data.error') : t(`relayBackup.${result}`);
        return;
      }
      account = who;
      password = '';
    } finally {
      busy = false;
    }
  }

  async function signOut(): Promise<void> {
    busy = true;
    try {
      await signOutAccount();
      account = null;
      registered = false;
      leaving = false;
    } finally {
      busy = false;
    }
  }
</script>

<section class="glass-card" data-testid="me-account" aria-labelledby="me-account-title">
  <h3 id="me-account-title">{t('me.account')}</h3>
  <div class="seg" role="group" aria-label={t('me.account')} data-testid="account-mode">
    <button type="button" aria-pressed={!(account || registered)} onclick={() => pick(false)}>{t('firstrun.account.local')}</button>
    <button type="button" aria-pressed={!!(account || registered)} data-testid="account-registered" onclick={() => pick(true)}>{t('me.account.registered')}</button>
  </div>

  {#if account}
    <p data-testid="account-name">{t('me.account.on')} <strong>{account}</strong></p>
    {#if leaving}
      <div class="confirm" role="group" aria-label={t('me.account.signOut')}>
        <p class="hint">{t('me.account.signOutConfirm')}</p>
        <div class="chips">
          <button type="button" class="btn" disabled={busy} data-testid="account-signout-yes" onclick={() => void signOut()}>{t('me.account.signOut')}</button>
          <button type="button" class="btn" onclick={() => (leaving = false)}>{t('data.cancel')}</button>
        </div>
      </div>
    {:else}
      <div class="chips">
        <button type="button" class="btn" data-testid="account-signout" onclick={() => (leaving = true)}>{t('me.account.signOut')}</button>
        <a class="btn" href={ACCOUNT_PORTAL} target="_blank" rel="noopener noreferrer" data-testid="account-manage">{t('me.account.manage')}</a>
      </div>
    {/if}
  {:else if account === null && registered}
    <div class="panel" data-testid="account-panel">
      {#if back?.kind === 'signin'}<p class="hint">{t('firstrun.signin.done')}</p>{/if}
      <ul class="adds">
        {#each ADDS as key (key)}<li>{t(key)}</li>{/each}
      </ul>
      {#if prices}<p class="hint" data-testid="account-price">{t('me.account.price').replace('{price}', prices)}</p>{/if}
      <form
        class="form"
        onsubmit={(e) => {
          e.preventDefault();
          void signIn();
        }}
      >
        <label class="field">
          {t('relayBackup.name')}
          <input bind:value={login} type="text" autocomplete="username" autocapitalize="none" spellcheck="false" data-testid="account-login" />
        </label>
        <label class="field">
          {t('relayBackup.password')}
          <input bind:value={password} type="password" autocomplete="current-password" maxlength="200" data-testid="account-password" />
        </label>
        <div class="chips">
          <button type="submit" class="btn" disabled={busy || !login || !password} data-testid="account-signin">{t('firstrun.signin.go')}</button>
          <button type="button" class="btn" data-testid="account-register" onclick={() => void leaveForRegistration()}>{t('me.account.new')}</button>
        </div>
      </form>
      {#if note}<p role="alert" class="hint">{note}</p>{/if}
    </div>
  {/if}

  <h4 class="group-label">{t('me.pin')}</h4>
  <p class="status" class:open={!session.profile.pin} data-testid="pin-status">
    {#if session.profile.pin}<svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.check} /></svg>{/if}
    {session.profile.pin ? t('profiles.pinOn') : t('me.pin.none')}
  </p>
  <div class="chips">
    {#if session.profile.pin}
      <button type="button" class="btn" onclick={() => (pad = changePin(session.profile, (next) => (pad = next)))}>{t('profiles.pinChange')}</button>
      <button type="button" class="btn" onclick={() => (pad = removePin(session.profile))}>{t('profiles.pinClear')}</button>
    {:else}
      <button type="button" class="btn" onclick={() => (pad = choosePin(session.profile))}>{t('profiles.pinSet')}</button>
    {/if}
  </div>
  {#if session.profile.pin}
    {@const delay = session.profile.lockMinutes ?? DEFAULT_LOCK_MINUTES}
    <p class="group-label" id="me-lock-title">{t('profiles.lockAfter')}</p>
    <div class="chips" role="radiogroup" aria-labelledby="me-lock-title" data-testid="lock-minutes">
      {#each LOCK_MINUTES as m (m)}
        <button type="button" class="chip" role="radio" aria-checked={m === delay} onclick={() => void chooseLockMinutes(m)}
          >{t('profiles.lockMinutes').replace('{n}', String(m))}</button
        >
      {/each}
    </div>
  {/if}
</section>

{#if pad}
  {#key pad}
    <PinPad title={pad.title} lockOf={pad.lockOf} confirm={pad.confirm ?? false} submit={pad.submit} onclose={() => (pad = null)} />
  {/key}
{/if}

<style>
  section {
    margin-top: var(--s-4);
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
  }
  p,
  h4 {
    margin: 0;
  }
  h4 {
    margin-top: var(--s-3);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s-2);
  }
  .panel,
  .form,
  .confirm {
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
  }
  .adds {
    margin: 0;
    padding-left: 1.2rem;
    line-height: 1.4;
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    font-size: var(--fs-meta);
    font-weight: 600;
  }
  .status {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
  }
  .status svg {
    flex: none;
    margin-top: 0.1rem;
    color: var(--icon);
  }
  .status.open {
    color: var(--text-dim);
  }
</style>
