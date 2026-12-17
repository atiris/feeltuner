<script lang="ts">
  import { DEFAULT_LOCK_MINUTES, LOCK_MINUTES, OWNER_ID, type Profile } from '../domain/profile';
  import { t } from './i18n.svelte';
  import KidLog from './KidLog.svelte';
  import PinPad from './PinPad.svelte';
  import {
    addProfile,
    chooseHue,
    chooseKids,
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
  import { FAMILIES, familyHue } from '../gfx/color';
  import { dock } from './dock-state.svelte';
  import { isGuest, session } from './session.svelte';
  import { helpHref, routeHref } from './routes';
  import { showToast } from './toast-state.svelte';

  type Pad = { title: string; confirm?: boolean; lockOf?: string; submit: (pin: string) => ReturnType<typeof verifyPin> };

  /** The families' hues offered for the profile drop; mixed is no colour. */
  const HUE_FAMILIES = FAMILIES.filter((f) => f !== 'mixed');

  let name = $state('');
  let pad = $state<Pad | null>(null);
  let removing = $state<string | null>(null);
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
            {#if manage}
              <input
                class="name"
                type="text"
                aria-label={t('profiles.shownAs')}
                value={p.name}
                placeholder={label(p)}
                maxlength="30"
                autocomplete="off"
                onchange={(e) => {
                  void renameProfile(p.id, e.currentTarget.value);
                  if (!e.currentTarget.value.trim()) e.currentTarget.value = p.name;
                }}
              />
            {:else}
              <strong>{label(p)}</strong>
            {/if}
            {#if p.kind === 'child'}<span class="muted">{t('profiles.child.tag')}</span>{/if}
            {#if p.id === session.profile.id}<span class="muted">{t('profiles.active')}</span>{/if}
          </div>
          {#if p.id === session.profile.id && manage}
            <div class="actions" role="group" aria-label={t('profiles.hue')} data-testid="profile-hues">
              {#each HUE_FAMILIES as f (f)}
                <button
                  type="button"
                  class="drop pick"
                  style:--hue={`var(--hue-${f})`}
                  aria-label={f}
                  aria-pressed={Math.round(p.hue) === Math.round(familyHue(f))}
                  onclick={() => void chooseHue(familyHue(f))}
                ></button>
              {/each}
            </div>
          {/if}
          {#if p.id === session.profile.id && p.kind !== 'child'}
            <div class="actions" role="radiogroup" aria-label={t('profiles.mode')} data-testid="profile-mode">
              <button type="button" class="chip" role="radio" aria-checked={!dock.kids} onclick={() => void chooseKids(false)}>{t('firstrun.mode.adult')}</button>
              <button type="button" class="chip" role="radio" aria-checked={dock.kids} onclick={() => void chooseKids(true)}>{t('firstrun.mode.kid')}</button>
              <span class="muted">{t('profiles.mode.hint')}</span>
            </div>
          {/if}
          {#if manage}
            <div class="actions pin-row">
              {#if p.kind === 'child'}
                <button type="button" class="btn" onclick={() => (logFor = p)}>
                  {t('profiles.logFor').replace('{name}', p.name)}
                </button>
              {/if}
              {#if p.pin}
                <button type="button" class="btn" onclick={() => (pad = changePin(p))}>{t('profiles.pinChange')}</button>
                <button type="button" class="btn" onclick={() => (pad = removePin(p))}>{t('profiles.pinClear')}</button>
              {:else}
                <button type="button" class="btn" onclick={() => (pad = choosePin(p))}>{t('profiles.pinSet')}</button>
              {/if}
              {#if p.id !== OWNER_ID}
                {#if removing === p.id}
                  <span class="muted">{t('profiles.removeConfirm').replace('{name}', p.name)}</span>
                  <button
                    type="button"
                    class="btn danger"
                    onclick={async () => {
                      removing = null;
                      await removeProfile(p.id);
                    }}>{t('profiles.removeYes')}</button
                  >
                  <button type="button" class="btn" onclick={() => (removing = null)}>{t('pin.cancel')}</button>
                {:else}
                  <button type="button" class="btn danger" onclick={() => (removing = p.id)}>{t('profiles.remove')}</button>
                {/if}
              {/if}
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    {#if session.profile.pin}
      {@const delay = session.profile.lockMinutes ?? DEFAULT_LOCK_MINUTES}
      <div class="actions" role="radiogroup" aria-label={t('profiles.lockAfter')} data-testid="lock-minutes">
        <span class="muted">{t('profiles.lockAfter')}</span>
        {#each LOCK_MINUTES as m (m)}
          <button type="button" class="chip" role="radio" aria-checked={m === delay} onclick={() => void chooseLockMinutes(m)}
            >{t('profiles.lockMinutes').replace('{n}', String(m))}</button
          >
        {/each}
      </div>
    {/if}
    <button type="button" class="btn" onclick={() => (switcher.open = true)}>{t('profiles.switch')}</button>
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
        <button type="button" class="btn" disabled={!name.trim()} onclick={() => add('adult')}>{t('profiles.adult')}</button>
        <button type="button" class="btn" disabled={!name.trim()} onclick={() => add('child')}>{t('profiles.child')}</button>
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
  p {
    margin: 0;
    line-height: 1.5;
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-meta);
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
  .pin-row {
    margin-top: 0.3rem;
  }
  .name {
    flex: 1;
    min-width: 8rem;
    font-weight: 600;
  }
  /* A feeling drop at 40 px with a 48 px hit area; the picked one wears the white ring. */
  .drop.pick {
    position: relative;
    width: 40px;
    height: 40px;
    padding: 0;
    border: 0;
    cursor: pointer;
  }
  .drop.pick::after {
    content: '';
    position: absolute;
    inset: -4px;
  }
  .drop.pick[aria-pressed='true'] {
    box-shadow: 0 0 0 2px var(--ink-0), 0 0 0 4px var(--text);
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
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .btn.danger {
    color: var(--c-threat);
  }
</style>
