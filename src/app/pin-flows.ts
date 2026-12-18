import { OWNER_ID, type ChildWriter, type Profile } from '../domain/profile';
import { t } from './i18n.svelte';
import { clearPin, ownerHasPin, setPin, setWriter, verifyPin } from './profile-state.svelte';
import { showToast } from './toast-state.svelte';

/** One PIN pad step: its title, whether it asks twice, whose lock it counts, and what a full PIN does. */
export type Pad = { title: string; confirm?: boolean; lockOf?: string; submit: (pin: string) => ReturnType<typeof verifyPin> };

/** A new PIN for `p`; `oldPin` is the verified current PIN of a change, so the private records move to the new key. */
export const choosePin = (p: Profile, oldPin?: string): Pad => ({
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

/** Asks the current PIN, then shows the pad for the new one through `show`. */
export const changePin = (p: Profile, show: (pad: Pad) => void): Pad => askCurrent(p, (current) => show(choosePin(p, current)));

export const removePin = (p: Profile): Pad => askCurrent(p, async (current) => void (await clearPin(p.id, current)));

/**
 * Changing who writes for a child asks the owner's PIN; an owner without one chooses it first
 * (only in the owner's session: a child's page offers the choice only once that PIN exists),
 * since a child who writes alone leaves only with it.
 */
export const writerPad = (childId: string, writer: ChildWriter): Pad =>
  ownerHasPin()
    ? { title: t('pin.enter'), lockOf: OWNER_ID, submit: (pin) => setWriter(childId, writer, pin) }
    : {
        title: t('pin.new'),
        confirm: true,
        submit: async (pin) => {
          if (!(await setPin(OWNER_ID, pin))) return { ok: false, lockedUntil: 0, triesLeft: 0 };
          showToast({ message: t('pin.saved'), undo: null });
          return setWriter(childId, writer, pin);
        },
      };
