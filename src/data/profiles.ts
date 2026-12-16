import {
  FREE_TRIES,
  GUEST_ID,
  OWNER_ID,
  demoData,
  isValidPin,
  lockoutMs,
  type PinRecord,
  type Profile,
} from '../domain/profile';
import { b64, unb64 } from './crypto';
import { hasIntimate, rewrappedKey } from './intimate';
import { deleteSetting, getSetting, identityKey, moodKey, relayDeviceKey, reminderKey, setSetting, statusKey, type Db } from './db';

const ACTIVE = 'activeProfile';
const PBKDF2_ROUNDS = 210_000;

async function derive(pin: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ROUNDS }, key, 256);
  return b64(new Uint8Array(bits));
}

export async function hashPin(pin: string): Promise<PinRecord> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  return { salt: b64(salt), hash: await derive(pin, salt) };
}

export async function listProfiles(db: Db): Promise<Profile[]> {
  return (await db.getAll('profiles')).sort((a, b) => a.createdAt - b.createdAt);
}

export const getProfile = (db: Db, id: string): Promise<Profile | undefined> => db.get('profiles', id);

export async function saveProfile(db: Db, profile: Profile): Promise<void> {
  await db.put('profiles', { ...profile });
}

/** The profile in use; the owner when none was chosen or the chosen one is gone. */
export async function getActiveProfile(db: Db): Promise<Profile> {
  const id = (await getSetting<string>(db, ACTIVE)) ?? OWNER_ID;
  const profile = (await getProfile(db, id)) ?? (await getProfile(db, OWNER_ID));
  if (!profile) throw new Error('owner profile missing');
  return profile;
}

export const setActiveProfile = (db: Db, id: string): Promise<void> => setSetting(db, ACTIVE, id);

/** Removes a profile with every entry, event, peer, received snapshot, talk message and setting it owns. */
export async function wipeProfile(db: Db, id: string): Promise<void> {
  const tx = db.transaction(['entries', 'events', 'peers', 'snapshots', 'talks', 'people', 'settings', 'profiles'], 'readwrite');
  for (const store of ['entries', 'events', 'peers', 'snapshots', 'talks', 'people'] as const) {
    for (const rec of await tx.objectStore(store).getAll()) {
      if (rec.profileId === id) await tx.objectStore(store).delete(rec.id);
    }
  }
  await tx.objectStore('settings').delete(moodKey(id));
  await tx.objectStore('settings').delete(statusKey(id));
  await tx.objectStore('settings').delete(lockKey(id));
  await tx.objectStore('settings').delete(identityKey(id));
  await tx.objectStore('settings').delete(relayDeviceKey(id));
  await tx.objectStore('settings').delete(reminderKey(id));
  await tx.objectStore('profiles').delete(id);
  await tx.done;
}

const lockKey = (id: string): string => `pinLock:${id}`;

interface LockState {
  fails: number;
  until: number;
}

/**
 * Sets a PIN. Changing the owner's PIN passes the old one: the intimate diary key is then
 * rewrapped and stored in the same transaction as the new hash, so the two never disagree.
 */
export async function setPin(db: Db, id: string, pin: string, oldPin?: string): Promise<boolean> {
  const profile = await getProfile(db, id);
  if (!profile || !isValidPin(pin)) return false;
  const pinRecord = await hashPin(pin);
  const wrapped = id === OWNER_ID && oldPin ? await rewrappedKey(db, oldPin, pin) : null;
  const tx = db.transaction(['profiles', 'settings'], 'readwrite');
  await tx.objectStore('profiles').put({ ...profile, pin: pinRecord });
  await tx.objectStore('settings').delete(lockKey(id));
  if (wrapped) await tx.objectStore('settings').put(wrapped);
  await tx.done;
  return true;
}

/** Removes a PIN; false when the owner's PIN still locks an intimate diary. */
export async function clearPin(db: Db, id: string): Promise<boolean> {
  const profile = await getProfile(db, id);
  if (!profile) return true;
  if (id === OWNER_ID && (await hasIntimate(db))) return false;
  const { pin: _pin, ...rest } = profile;
  await saveProfile(db, rest);
  await deleteSetting(db, lockKey(id));
  return true;
}

/** When the lockout of a profile's PIN ends; 0 when it is not locked. */
export async function pinLockedUntil(db: Db, id: string, now = Date.now()): Promise<number> {
  const lock = await getSetting<LockState>(db, lockKey(id));
  return lock && lock.until > now ? lock.until : 0;
}

export type PinCheck ={ ok: true } | { ok: false; lockedUntil: number; triesLeft: number };

/** Checks a PIN; five wrong tries in a row lock the profile for a growing delay. */
export async function checkPin(db: Db, id: string, pin: string, now = Date.now()): Promise<PinCheck> {
  const profile = await getProfile(db, id);
  if (!profile?.pin) return { ok: true };
  const lock = (await getSetting<LockState>(db, lockKey(id))) ?? { fails: 0, until: 0 };
  if (lock.until > now) return { ok: false, lockedUntil: lock.until, triesLeft: 0 };
  const hash = await derive(pin, unb64(profile.pin.salt));
  if (hash === profile.pin.hash) {
    await deleteSetting(db, lockKey(id));
    return { ok: true };
  }
  const fails = lock.fails + 1;
  const until = lockoutMs(fails) > 0 ? now + lockoutMs(fails) : 0;
  await setSetting(db, lockKey(id), { fails, until });
  return { ok: false, lockedUntil: until, triesLeft: Math.max(0, FREE_TRIES - fails) };
}

/** Starts guest mode with fresh fictional data; needs the owner's PIN to be set. */
export async function startGuest(db: Db, eventTitle: string, now = Date.now()): Promise<Profile | null> {
  const owner = await getProfile(db, OWNER_ID);
  if (!owner?.pin) return null;
  await wipeProfile(db, GUEST_ID);
  const guest: Profile = { id: GUEST_ID, name: '', kind: 'guest', hue: 40, level: 'full', createdAt: now };
  const { entries, events } = demoData(GUEST_ID, now, eventTitle);
  const tx = db.transaction(['entries', 'events', 'profiles', 'settings'], 'readwrite');
  for (const e of entries) await tx.objectStore('entries').put(e);
  for (const e of events) await tx.objectStore('events').put(e);
  await tx.objectStore('profiles').put(guest);
  await tx.objectStore('settings').put({ key: ACTIVE, value: GUEST_ID });
  await tx.done;
  return guest;
}

/** Ends guest mode when the owner's PIN is right: the guest's data is wiped. */
export async function endGuest(db: Db, ownerPin: string, now = Date.now()): Promise<PinCheck> {
  const check = await checkPin(db, OWNER_ID, ownerPin, now);
  if (!check.ok) return check;
  await wipeProfile(db, GUEST_ID);
  await setActiveProfile(db, OWNER_ID);
  return check;
}
