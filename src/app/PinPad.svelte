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
  let shake = $state(false);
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
      shake = true;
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

<Sheet label={heading} title={heading} closable={!alt} {onclose}>
  <div class="pad" data-testid="pin-pad">
    <div class="slots" class:shake aria-hidden="true" onanimationend={() => (shake = false)}>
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
      <span></span>
      <button type="button" class="key" disabled={locked} onclick={() => press('0')}>0</button>
      <button type="button" class="key" aria-label={t('pin.erase')} onclick={erase}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11v12H9l-6-6zM12.5 9.5l5 5M17.5 9.5l-5 5" /></svg>
      </button>
    </div>
    {#if alt}
      <button type="button" class="btn" onclick={alt.action}>{alt.label}</button>
    {/if}
  </div>
</Sheet>

<style>
  .pad {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--s-3);
  }
  .slots {
    display: flex;
    gap: 16px;
    min-height: 14px;
  }
  .slot {
    width: 14px;
    height: 14px;
    border-radius: 50%;
    border: 1.5px solid rgb(255 255 255 / 0.4);
    transition: background var(--dur-fast);
  }
  .slot.filled {
    background: var(--glass-strong);
    border-color: var(--glass-strong);
  }
  .shake {
    animation: shake 360ms ease-out;
  }
  @keyframes shake {
    20% {
      transform: translateX(-8px);
    }
    45% {
      transform: translateX(7px);
    }
    70% {
      transform: translateX(-4px);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .shake {
      animation: none;
    }
  }
  .msg {
    margin: 0;
    min-height: 1.4em;
    color: var(--text-dim);
    font-size: var(--fs-meta);
    text-align: center;
  }
  .keys {
    display: grid;
    grid-template-columns: repeat(3, 64px);
    gap: 12px;
  }
  .key {
    width: 64px;
    height: 64px;
    display: grid;
    place-items: center;
    padding: 0;
    font: inherit;
    font-size: 24px;
    color: var(--text);
    border-radius: 50%;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
    backdrop-filter: blur(10px);
    cursor: pointer;
  }
  .key svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .key:disabled {
    opacity: 0.4;
    cursor: default;
  }
</style>
