<script lang="ts">
  import { onMount } from 'svelte';
  import type { PinCheck } from '../data/profiles';
  import { PIN_LENGTH } from '../domain/profile';
  import { t, tn } from './i18n.svelte';
  import { pinLock } from './profile-state.svelte';
  import Sheet from './Sheet.svelte';

  interface Props {
    title: string;
    /** Ask for the PIN twice (choosing a new one); `submit` then gets it once. */
    confirm?: boolean;
    /** Resolves ok when the PIN was accepted; the pad then closes itself. */
    submit: (pin: string) => Promise<PinCheck>;
    /** The profile whose PIN is asked, so a running lockout shows at once. */
    lockOf?: string;
    /** Replaces the cancel key, e.g. "switch profile" on the lock screen. */
    alt?: { label: string; action: () => void };
    onclose: () => void;
  }
  let { title, confirm = false, submit, lockOf, alt, onclose }: Props = $props();

  const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9'];
  let digits = $state('');
  let first = '';
  let again = $state(false);
  let message = $state('');
  let lockedUntil = $state(0);
  let now = $state(Date.now());
  let busy = false;

  const waitSeconds = $derived(Math.max(0, Math.ceil((lockedUntil - now) / 1000)));
  const locked = $derived(waitSeconds > 0);
  const heading = $derived(again ? t('pin.again') : title);

  onMount(() => {
    if (lockOf) void pinLock(lockOf).then((until) => (lockedUntil = Math.max(lockedUntil, until)));
    const timer = window.setInterval(() => (now = Date.now()), 500);
    return () => clearInterval(timer);
  });

  async function complete(pin: string): Promise<void> {
    if (confirm && !again) {
      first = pin;
      again = true;
      message = '';
      digits = '';
      return;
    }
    if (confirm && pin !== first) {
      again = false;
      first = '';
      digits = '';
      message = t('pin.mismatch');
      return;
    }
    busy = true;
    try {
      const check = await submit(pin);
      if (check.ok) {
        onclose();
        return;
      }
      digits = '';
      now = Date.now();
      lockedUntil = check.lockedUntil;
      message = check.lockedUntil > now ? '' : `${t('pin.wrong')} ${tn('pin.tries', check.triesLeft)}`;
    } finally {
      busy = false;
    }
  }

  function press(d: string): void {
    if (locked || busy || digits.length >= PIN_LENGTH) return;
    message = '';
    digits += d;
    if (digits.length === PIN_LENGTH) void complete(digits);
  }

  function erase(): void {
    digits = digits.slice(0, -1);
  }

  function keys(e: KeyboardEvent): void {
    if (/^\d$/.test(e.key)) press(e.key);
    else if (e.key === 'Backspace') erase();
  }
</script>

<svelte:window onkeydown={keys} />

<Sheet label={heading} {onclose}>
  <div class="pad" data-testid="pin-pad">
    <h3>{heading}</h3>
    <div class="slots" aria-hidden="true">
      {#each { length: PIN_LENGTH } as _, i (i)}
        <span class="slot" class:filled={i < digits.length}></span>
      {/each}
    </div>
    <p class="msg" role="status" aria-live="polite">
      {#if locked}{t('pin.locked')} {waitSeconds} {t('pin.seconds')}{:else if message}{message}{:else if confirm && !again}{t('pin.remember')}{/if}
    </p>
    <div class="keys">
      {#each KEYS as d (d)}
        <button type="button" class="key" disabled={locked} onclick={() => press(d)}>{d}</button>
      {/each}
      <button type="button" class="key soft" onclick={alt?.action ?? onclose}>{alt?.label ?? t('pin.cancel')}</button>
      <button type="button" class="key" disabled={locked} onclick={() => press('0')}>0</button>
      <button type="button" class="key soft" aria-label={t('pin.erase')} onclick={erase}>&#9003;</button>
    </div>
  </div>
</Sheet>

<style>
  .pad {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.6rem;
  }
  h3 {
    margin: 0;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  .slots {
    display: flex;
    gap: 0.8rem;
    min-height: 1.6rem;
  }
  .slot {
    width: 1.4rem;
    height: 1.4rem;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    border: 1.5px solid rgb(255 255 255 / 0.4);
    transition: background var(--dur-fast);
  }
  .slot.filled {
    background: radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.55), transparent 40%), var(--c-calm);
    border-color: var(--c-calm);
  }
  .msg {
    margin: 0;
    min-height: 1.4em;
    color: var(--text-dim);
    font-size: var(--fs-0);
    text-align: center;
  }
  .keys {
    display: grid;
    grid-template-columns: repeat(3, 4.4rem);
    gap: 0.7rem;
  }
  .key {
    width: 4.4rem;
    height: 4.4rem;
    font: inherit;
    font-size: var(--fs-2);
    color: var(--text);
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.18), transparent 45%), rgb(255 255 255 / 0.06);
    cursor: pointer;
  }
  .key.soft {
    font-size: var(--fs-0);
    background: none;
  }
  .key:disabled {
    opacity: 0.4;
    cursor: default;
  }
</style>
