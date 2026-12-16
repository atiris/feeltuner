import { getDb } from '../data/db';
import { dropKey, hasKey } from '../data/private-store';
import { unlockProfile, type PinCheck } from '../data/profiles';
import { DEFAULT_LOCK_MINUTES } from '../domain/profile';
import { closeComposer } from './composer-state.svelte';
import { session } from './session.svelte';

/**
 * The profile lock. A profile with a PIN is locked until its PIN is entered and locks
 * itself again after its delay without input; time in the background counts as no input.
 * Locked, only the PIN pad and the profile switcher show and the private key is gone.
 */
export const lock = $state({ locked: false });

/** Bumped by every lock, so an unlock that finishes after one is dropped. */
let epoch = 0;
let lastInput = Date.now();

const delayMs = (): number => (session.profile.lockMinutes ?? DEFAULT_LOCK_MINUTES) * 60_000;

/** Locks the profile in use when it has a PIN; the key is dropped either way. */
export function lockNow(): void {
  epoch++;
  dropKey();
  if (!session.profile.pin) return;
  lock.locked = true;
  closeComposer();
}

/** Brings the lock in line with the profile in use: locked when it has a PIN and no key is held. */
export function settleLock(): void {
  lock.locked = session.profile.pin !== undefined && !hasKey(session.profile.id);
  lastInput = Date.now();
}

/** Unlocks the profile in use with its PIN (with the PIN lockout). */
export async function unlock(pin: string): Promise<PinCheck> {
  const started = epoch;
  const id = session.profile.id;
  const check = await unlockProfile(await getDb(), id, pin);
  if (check.ok && started === epoch && id === session.profile.id) settleLock();
  else if (check.ok) dropKey();
  return check;
}

function idle(): void {
  const since = Date.now() - lastInput;
  // A clock set back counts as time gone by.
  if (!lock.locked && session.profile.pin && (since >= delayMs() || since < 0)) lockNow();
}

/** Watches input and visibility; returns the cleanup. */
export function startAutoLock(): () => void {
  const touched = (): void => {
    // Input that arrives after the delay first locks: a tap on a screen left alone does not count.
    idle();
    lastInput = Date.now();
  };
  const events = ['pointerdown', 'keydown', 'touchstart', 'wheel'] as const;
  for (const name of events) window.addEventListener(name, touched, { capture: true, passive: true });
  const shown = (): void => {
    if (document.visibilityState === 'visible') idle();
  };
  document.addEventListener('visibilitychange', shown);
  const timer = window.setInterval(idle, 5_000);
  return () => {
    for (const name of events) window.removeEventListener(name, touched, { capture: true });
    document.removeEventListener('visibilitychange', shown);
    clearInterval(timer);
  };
}
