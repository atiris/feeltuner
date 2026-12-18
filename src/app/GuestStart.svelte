<script lang="ts">
  import { t } from './i18n.svelte';
  import PinPad from './PinPad.svelte';
  import { choosePin } from './pin-flows';
  import { enterGuest, ownerHasPin } from './profile-state.svelte';
  import { routeHref } from './routes';
  import { session } from './session.svelte';
  import Sheet from './Sheet.svelte';

  /**
   * Before guest mode starts (the owner only): only the owner's PIN ends it, so an owner without
   * one chooses it first; cancelling that starts nothing.
   */
  let { onclose }: { onclose: () => void } = $props();

  let pinning = $state(false);

  async function start(): Promise<void> {
    if (!(await enterGuest())) return;
    onclose();
    location.hash = routeHref('');
  }

  const pad = $derived.by(() => {
    const own = choosePin(session.profile);
    return {
      ...own,
      submit: async (pin: string) => {
        const check = await own.submit(pin);
        // The pad closes first; the guest starts once the PIN is stored.
        if (check.ok) setTimeout(() => void start(), 0);
        return check;
      },
    };
  });
</script>

{#if pinning}
  <PinPad title={pad.title} confirm submit={pad.submit} onclose={() => (pinning = false)} />
{:else}
  <Sheet label={t('guest.title')} title={t('guest.title')} {onclose}>
    <div class="guest" data-testid="guest-start">
      <p>{t('guest.body')}</p>
      <p class="hint" data-testid="guest-pin-ends">{t('guest.pinEnds')}</p>
      <button type="button" class="btn" data-testid="guest-start-now" onclick={() => (ownerHasPin() ? void start() : (pinning = true))}>{t('guest.start')}</button>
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
