<script lang="ts">
  import { OWNER_ID, type Profile } from '../domain/profile';
  import { t } from './i18n.svelte';
  import PinPad from './PinPad.svelte';
  import { enterGuest, roster, setPin } from './profile-state.svelte';
  import { routeHref } from './routes';
  import { session } from './session.svelte';
  import Sheet from './Sheet.svelte';
  import { showToast } from './toast-state.svelte';

  /**
   * Before guest mode starts: it ends with a normal profile switch, so only a PIN keeps the
   * guest out of a profile. Offers a PIN for the profile in use, names the other unlocked
   * ones, and still lets the person start.
   */
  let { onclose }: { onclose: () => void } = $props();

  let pinning = $state(false);
  const label = (p: Profile): string => (p.id === OWNER_ID && !p.name ? t('profiles.me') : p.name);
  const ownPin = $derived(!!session.profile.pin);
  const unlockedOthers = $derived(roster.profiles.filter((p) => p.id !== session.profile.id && !p.pin));

  async function start(): Promise<void> {
    await enterGuest();
    onclose();
    location.hash = routeHref('');
  }
</script>

{#if pinning}
  <PinPad
    title={t('pin.new')}
    confirm
    submit={async (pin) => {
      if (!(await setPin(session.profile.id, pin))) return { ok: false, lockedUntil: 0, triesLeft: 0 };
      showToast({ message: t('pin.saved'), undo: null });
      return { ok: true };
    }}
    onclose={() => (pinning = false)}
  />
{:else}
  <Sheet label={t('guest.title')} title={t('guest.title')} {onclose}>
    <div class="guest" data-testid="guest-start">
      <p>{t('guest.body')}</p>
      <p data-testid="guest-warn">{t('guest.warn')}</p>
      {#if !ownPin}
        <p class="hint" data-testid="guest-own-open">{t('guest.ownOpen')}</p>
        <button type="button" class="btn" data-testid="guest-add-pin" onclick={() => (pinning = true)}>{t('guest.addPin')}</button>
      {/if}
      {#if unlockedOthers.length}
        <p class="hint" data-testid="guest-others-open">
          {t(ownPin ? 'guest.othersOpen' : 'guest.severalOpen').replace('{names}', unlockedOthers.map(label).join(', '))}
        </p>
      {/if}
      <p class="hint">{t('guest.ends')}</p>
      <button type="button" class="btn" data-testid="guest-start-now" onclick={() => void start()}>{t('guest.start')}</button>
    </div>
  </Sheet>
{/if}

<style>
  .guest {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.7rem;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .hint {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
</style>
