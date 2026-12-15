import { getDb } from '../data/db';
import { unlockIntimate } from '../data/intimate';
import { checkPin, type PinCheck } from '../data/profiles';
import { OWNER_ID } from '../domain/profile';

/** The diary key lives only in memory while the diary is open; any leave, switch or reload locks it. */
export const diary = $state<{ key: CryptoKey | null }>({ key: null });

/** Bumped by every lock, so an unlock that finishes after one is dropped. */
let epoch = 0;

export const lockDiary = (): void => {
  epoch++;
  diary.key = null;
};

/** Checks the owner's PIN (with its lockout) and opens the diary with it. */
export async function unlockDiary(pin: string): Promise<PinCheck> {
  const started = epoch;
  const db = await getDb();
  const check = await checkPin(db, OWNER_ID, pin);
  if (!check.ok) return check;
  try {
    const key = await unlockIntimate(db, pin);
    if (started === epoch) diary.key = key;
    return check;
  } catch {
    // The PIN is right but does not open the diary key: treat it as a wrong try.
    return { ok: false, lockedUntil: 0, triesLeft: 0 };
  }
}
