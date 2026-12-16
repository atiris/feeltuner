<script lang="ts">
  import { DEFAULT_LOCK_MINUTES, LOCK_MINUTES, OWNER_ID, type Profile } from '../domain/profile';
  import { t } from './i18n.svelte';
  import KidLog from './KidLog.svelte';
  import PinPad from './PinPad.svelte';
  import {
    addProfile,
    chooseLockMinutes,
    clearPin,
    enterGuest,
    exitGuest,
    featureOn,
    ownerHasPin,
    removeProfile,
    renameProfile,
    roster,
    setPin,
    switcher,
    verifyPin,
  } from './profile-state.svelte';
  import { dock } from './dock-state.svelte';
  import { isGuest, session } from './session.svelte';
  import { helpHref, routeHref } from './routes';
  import { showToast } from './toast-state.svelte';

  type Pad = { title: string; confirm?: boolean; lockOf?: string; submit: (pin: string) => ReturnType<typeof verifyPin> };

  let name = $state('');
  let pad = $state<Pad | null>(null);
  let removing = $state<string | null>(null);
  /** The profile being renamed and the name typed so far. */
  let renaming = $state<{ id: string; name: string } | null>(null);

  async function rename(e: SubmitEvent): Promise<void> {
    e.preventDefault();
    if (!renaming?.name.trim()) return;
    await renameProfile(renaming.id, renaming.name);
    renaming = null;
  }
  let logFor = $state<Profile | null>(null);

  /** A child's own session offers no way to manage people. */
  const manage = $derived(!dock.kids);
  /** New people and guests are offered only with family mode on. */
  const family = $derived(manage && featureOn('family'));
  const label = (p: Profile): string => (p.id === OWNER_ID && !p.name ? t('profiles.me') : p.name);

  async function add(kind: 'adult' | 'child'): Promise<void> {
    if (!name.trim()) return;
    await addProfile(name, kind, (roster.profiles.length * 67 + 200) % 360);
    name = '';
  }

  /** `oldPin` is the verified current PIN of a change; the profile's private records move to the new key. */
  const choosePin = (p: Profile, oldPin?: string): Pad => ({
    title: t('pin.new'),
    confirm: true,
    submit: async (pin) => {
      await setPin(p.id, pin, oldPin);
      showToast({ message: t('pin.saved'), undo: null });
      return { ok: true };
    },
  });

  /** Changing or removing a PIN first asks for the current one. */
  const askCurrent = (p: Profile, then: (current: string) => Promise<void> | void): Pad => ({
    title: t('profiles.pinCurrent'),
    lockOf: p.id,
    submit: async (pin) => {
      const check = await verifyPin(p.id, pin);
      if (check.ok) setTimeout(() => void then(pin), 0);
      return check;
    },
  });

  const changePin = (p: Profile): Pad =>
    askCurrent(p, (current) => {
      pad = choosePin(p, current);
    });
  const removePin = (p: Profile): Pad => askCurrent(p, async (current) => void (await clearPin(p.id, current)));

  const leaveGuest = (): Pad => ({ title: t('guest.exitPin'), lockOf: OWNER_ID, submit: exitGuest });
</script>

{#if isGuest()}
  <section class="block" data-testid="guest-exit">
    <h3>{t('guest.title')}</h3>
    <p class="muted">{t('guest.banner')}</p>
    <button type="button" class="btn" onclick={() => (pad = leaveGuest())}>{t('guest.exit')}</button>
  </section>
{:else}
  <section class="block" data-testid="profiles" aria-labelledby="profiles-title">
    <h3 id="profiles-title">{t('profiles.title')}</h3>
    <ul class="people">
      {#each roster.profiles as p (p.id)}
        <li data-profile={p.id}>
          <div class="head">
            <span class="drop" style:--hue={p.hue}></span>
            <strong>{label(p)}</strong>
            {#if p.kind === 'child'}<span class="muted">{t('profiles.child.tag')}</span>{/if}
            {#if p.id === session.profile.id}<span class="muted">{t('profiles.active')}</span>{/if}
          </div>
          {#if manage && renaming?.id === p.id}
            <form class="actions" onsubmit={rename}>
              <label class="field">
                {t('profiles.name')}
                <!-- svelte-ignore a11y_autofocus -->
                <input type="text" bind:value={renaming.name} maxlength="30" autocomplete="off" autofocus />
              </label>
              <button type="submit" class="btn soft" disabled={!renaming.name.trim()}>{t('profiles.renameSave')}</button>
              <button type="button" class="btn soft" onclick={() => (renaming = null)}>{t('pin.cancel')}</button>
            </form>
          {:else if manage}
            <div class="actions">
              <button type="button" class="btn soft" onclick={() => (renaming = { id: p.id, name: p.name || label(p) })}
                >{t('profiles.rename')}</button
              >
              {#if p.kind === 'child'}
                <button type="button" class="btn soft" onclick={() => (logFor = p)}>
                  {t('profiles.logFor').replace('{name}', p.name)}
                </button>
              {/if}
              {#if p.pin}
                <button type="button" class="btn soft" onclick={() => (pad = changePin(p))}>{t('profiles.pinChange')}</button>
                <button type="button" class="btn soft" onclick={() => (pad = removePin(p))}>{t('profiles.pinClear')}</button>
              {:else}
                <button type="button" class="btn soft" onclick={() => (pad = choosePin(p))}>{t('profiles.pinSet')}</button>
              {/if}
              {#if p.id !== OWNER_ID}
                {#if removing === p.id}
                  <span class="muted">{t('profiles.removeConfirm').replace('{name}', p.name)}</span>
                  <button
                    type="button"
                    class="btn soft danger"
                    onclick={async () => {
                      removing = null;
                      await removeProfile(p.id);
                    }}>{t('profiles.removeYes')}</button
                  >
                  <button type="button" class="btn soft" onclick={() => (removing = null)}>{t('pin.cancel')}</button>
                {:else}
                  <button type="button" class="btn soft danger" onclick={() => (removing = p.id)}>{t('profiles.remove')}</button>
                {/if}
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    {#if session.profile.pin}
      {@const delay = session.profile.lockMinutes ?? DEFAULT_LOCK_MINUTES}
      <div class="actions" role="group" aria-label={t('profiles.lockAfter')} data-testid="lock-minutes">
        <span class="muted">{t('profiles.lockAfter')}</span>
        {#each LOCK_MINUTES as m (m)}
          <button type="button" class="btn soft" aria-pressed={m === delay} onclick={() => void chooseLockMinutes(m)}
            >{t('profiles.lockMinutes').replace('{n}', String(m))}</button
          >
        {/each}
      </div>
    {/if}
    <button type="button" class="btn" onclick={() => (switcher.open = true)}>{t('profiles.switch')}</button>
    <p class="muted">{t('profiles.openHint')}</p>
    {#if manage && !ownerHasPin() && roster.profiles.some((p) => p.kind === 'child')}
      <p class="muted" data-testid="profiles-pin-hint">{t('profiles.pinForKids')}</p>
    {/if}
    <p class="muted"><a href={helpHref('profiles')}>{t('profiles.help')}</a></p>

    {#if family}
      <label class="field">
        {t('profiles.name')}
        <input type="text" bind:value={name} maxlength="30" autocomplete="off" />
      </label>
      <div class="actions">
        <button type="button" class="btn soft" disabled={!name.trim()} onclick={() => add('adult')}>{t('profiles.adult')}</button>
        <button type="button" class="btn soft" disabled={!name.trim()} onclick={() => add('child')}>{t('profiles.child')}</button>
      </div>
    {/if}
  </section>

  {#if family}
    <section class="block" data-testid="guest-start" aria-labelledby="guest-title">
      <h3 id="guest-title">{t('guest.title')}</h3>
      <p class="muted">{t('guest.body')}</p>
      {#if !ownerHasPin()}<p class="muted">{t('guest.needPin')}</p>{/if}
      <button type="button" class="btn" disabled={!ownerHasPin()} onclick={async () => {
          if (await enterGuest()) location.hash = routeHref('');
        }}>{t('guest.start')}</button>
    </section>
  {/if}
{/if}

{#if pad}
  {#key pad}
    <PinPad title={pad.title} lockOf={pad.lockOf} confirm={pad.confirm ?? false} submit={pad.submit} onclose={() => (pad = null)} />
  {/key}
{/if}
{#if logFor}
  <KidLog child={logFor} onclose={() => (logFor = null)} />
{/if}

<style>
  .block {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
    margin-top: 1.4rem;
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
  .people {
    list-style: none;
    margin: 0;
    padding: 0;
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .head,
  .actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .actions [aria-pressed='true'] {
    border-color: var(--c-calm);
    color: var(--text);
  }
  .drop {
    width: 1.6rem;
    height: 1.6rem;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.55), transparent 40%), hsl(var(--hue) 70% 62%);
  }
  .field {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  input {
    font: inherit;
    color: var(--text);
    padding: 0.7rem 0.9rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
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
  .btn:disabled {
    opacity: 0.4;
    cursor: default;
  }
</style>
