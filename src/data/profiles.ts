import {
  FREE_TRIES,
  GUEST_ID,
  OWNER_ID,
  SIMPLE_FEATURES,
  demoData,
  isValidPin,
  lockoutMs,
  switchNeedsOwnerPin,
  type ChildWriter,
  type PinRecord,
  type Profile,
} from '../domain/profile';
import { b64, randomBytes, unb64 } from './crypto';
import { deriveKey, dropKey, hasKey, holdKey, wrapKey, type ProfileKey } from './private-store';
import { deviceKey, looseKey, sealRecord } from './vault';
import { deleteSetting, getSetting, identityKey, moodKey, relayDeviceKey, reminderKey, setSetting, statusKey, type Db } from './db';

const ACTIVE = 'activeProfile';
const PBKDF2_ROUNDS = 210_000;

async function derive(pin: string, salt: Uint8Array<ArrayBuffer>): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: PBKDF2_ROUNDS }, key, 256);
  return b64(new Uint8Array(bits));
}

/** A PIN record that wraps the profile's private key `key`. */
async function hashPin(pin: string, key: CryptoKey): Promise<PinRecord> {
  const salt = randomBytes(16);
  const keySalt = b64(randomBytes(16));
  return { salt: b64(salt), hash: await derive(pin, salt), keySalt, wrapped: await wrapKey(pin, keySalt, key) };
}

const pinMatches = async (record: PinRecord, pin: string): Promise<boolean> =>
  (await derive(pin, unb64(record.salt))) === record.hash;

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

/**
 * Removes a profile with every entry, event, peer, received snapshot, talk message and setting it owns;
 * `activeAfter` becomes the profile in use in the same transaction.
 */
export async function wipeProfile(db: Db, id: string, activeAfter?: string): Promise<void> {
  const tx = db.transaction(
    ['entries', 'events', 'peers', 'snapshots', 'talks', 'people', 'groups', 'private', 'keys', 'settings', 'profiles'],
    'readwrite',
  );
  for (const store of ['entries', 'events', 'peers', 'snapshots', 'talks', 'people', 'groups', 'private'] as const) {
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
  await tx.objectStore('keys').delete(id);
  await tx.objectStore('profiles').delete(id);
  if (activeAfter !== undefined) await tx.objectStore('settings').put({ key: ACTIVE, value: activeAfter });
  await tx.done;
}

const lockKey = (id: string): string => `pinLock:${id}`;

interface LockState {
  fails: number;
  until: number;
}

/**
 * Stores the owner's new PIN (or none) in one transaction with where its private key goes: a
 * PIN wraps it (`next`), no PIN keeps it on the device. No record is re-encrypted. A key held
 * for the owner follows to the new PIN.
 */
async function changePin(db: Db, profile: Profile, next: PinRecord | null, key: CryptoKey): Promise<void> {
  const { pin: _pin, ...rest } = profile;
  const tx = db.transaction(['profiles', 'settings', 'keys'], 'readwrite');
  await tx.objectStore('profiles').put(next ? { ...rest, pin: next } : rest);
  // Without the owner's PIN nothing keeps a child in their profile: every child goes back to a parent writing.
  if (!next) {
    for (const p of await tx.objectStore('profiles').getAll()) {
      if (p.kind === 'child' && p.writer === 'child') await tx.objectStore('profiles').put({ ...p, writer: 'parent' });
    }
  }
  await tx.objectStore('settings').delete(lockKey(profile.id));
  const { private: _old, ...kept } = (await tx.objectStore('keys').get(profile.id)) ?? { profileId: profile.id };
  await tx.objectStore('keys').put(next ? kept : { ...kept, private: key });
  await tx.done;
  if (hasKey(profile.id)) {
    if (next) holdKey(profile.id, { key, keySalt: next.keySalt });
    else dropKey();
  }
}

/**
 * Sets a PIN; only the owner has one, and an owner who has one must pass it as `oldPin`. A first
 * PIN is chosen only in the owner's session, so no child picks the owner's PIN.
 * Returns the private key (the caller holds it when the profile is in use), or null when refused.
 */
export async function setPin(db: Db, id: string, pin: string, oldPin?: string): Promise<ProfileKey | null> {
  const profile = await getProfile(db, id);
  if (profile?.id !== OWNER_ID || !isValidPin(pin)) return null;
  if (!profile.pin && (await getActiveProfile(db)).id !== OWNER_ID) return null;
  if (profile.pin && (oldPin === undefined || !(await pinMatches(profile.pin, oldPin)))) return null;
  const { key } = profile.pin && oldPin !== undefined ? await deriveKey(oldPin, profile.pin) : { key: await looseKey(db, id) };
  const next = await hashPin(pin, key);
  await changePin(db, profile, next, key);
  return { key, keySalt: next.keySalt };
}

/** Removes a PIN when `pin` is the current one; the private key goes back to the device. */
export async function clearPin(db: Db, id: string, pin: string): Promise<boolean> {
  const profile = await getProfile(db, id);
  if (!profile?.pin) return true;
  if (!(await pinMatches(profile.pin, pin))) return false;
  await changePin(db, profile, null, (await deriveKey(pin, profile.pin)).key);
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
  if (await pinMatches(profile.pin, pin)) {
    await deleteSetting(db, lockKey(id));
    return { ok: true };
  }
  const fails = lock.fails + 1;
  const until = lockoutMs(fails) > 0 ? now + lockoutMs(fails) : 0;
  await setSetting(db, lockKey(id), { fails, until });
  return { ok: false, lockedUntil: until, triesLeft: Math.max(0, FREE_TRIES - fails) };
}

/** Checks a PIN like `checkPin`; when right, the profile's private key is derived and held in memory. */
export async function unlockProfile(db: Db, id: string, pin: string, now = Date.now()): Promise<PinCheck> {
  const check = await checkPin(db, id, pin, now);
  const record = (await getProfile(db, id))?.pin;
  if (check.ok && record) holdKey(id, await deriveKey(pin, record));
  return check;
}

const refused: PinCheck = { ok: false, lockedUntil: 0, triesLeft: 0 };

/**
 * Makes another profile the one in use, once the owner's PIN is right where the switch asks for
 * it (`switchNeedsOwnerPin`; none while the owner has none). Entering the owner unlocks its key.
 * Leaving guest mode this way wipes everything the guest did. The guest is never a target.
 */
export async function enterProfile(db: Db, id: string, pin: string, now = Date.now()): Promise<PinCheck> {
  const target = await getProfile(db, id);
  if (!target || target.kind === 'guest') return refused;
  const from = await getActiveProfile(db);
  const check: PinCheck = !switchNeedsOwnerPin(from, target)
    ? { ok: true }
    : id === OWNER_ID
      ? await unlockProfile(db, OWNER_ID, pin, now)
      : await checkPin(db, OWNER_ID, pin, now);
  if (!check.ok) return check;
  // Leaving the guest switches and wipes in one transaction, so no guest data outlives the switch.
  if ((await getSetting<string>(db, ACTIVE)) === GUEST_ID) await wipeProfile(db, GUEST_ID, id);
  else await setActiveProfile(db, id);
  return check;
}

/**
 * Starts guest mode with fresh fictional data; only an owner with a PIN can, since only that PIN
 * ends it. Null when the owner has none.
 */
export async function startGuest(db: Db, eventTitle: string, now = Date.now()): Promise<Profile | null> {
  if (!(await getProfile(db, OWNER_ID))?.pin) return null;
  await wipeProfile(db, GUEST_ID);
  const guest: Profile = { id: GUEST_ID, name: '', kind: 'guest', hue: 40, mode: 'complex', createdAt: now };
  const { entries, events } = demoData(GUEST_ID, now, eventTitle);
  const key = await deviceKey(db, GUEST_ID);
  const sealedEntries = await Promise.all(entries.map((e) => sealRecord<'entries'>(key, e)));
  const sealedEvents = await Promise.all(events.map((e) => sealRecord<'events'>(key, e)));
  const tx = db.transaction(['entries', 'events', 'profiles', 'settings'], 'readwrite');
  for (const e of sealedEntries) await tx.objectStore('entries').put(e);
  for (const e of sealedEvents) await tx.objectStore('events').put(e);
  await tx.objectStore('profiles').put(guest);
  await tx.objectStore('settings').put({ key: ACTIVE, value: GUEST_ID });
  await tx.done;
  return guest;
}

/** Adds a child; one who writes alone needs the owner's PIN to leave, so the owner must have one first (null otherwise). */
export async function addChild(db: Db, name: string, writer: ChildWriter, hue: number, now = Date.now()): Promise<Profile | null> {
  const child: Profile = { id: crypto.randomUUID(), name: name.trim(), kind: 'child', hue, mode: 'simple', on: [...SIMPLE_FEATURES], writer, createdAt: now };
  return (await putChild(db, child.id, () => child)) ? child : null;
}

/** Changes who writes a child's entries once the owner's PIN is right; `child` needs an owner with a PIN. */
export async function setWriter(db: Db, id: string, writer: ChildWriter, ownerPin: string, now = Date.now()): Promise<PinCheck> {
  if ((await getProfile(db, id))?.kind !== 'child') return refused;
  const check = await checkPin(db, OWNER_ID, ownerPin, now);
  if (!check.ok) return check;
  return (await putChild(db, id, (stored) => stored && { ...stored, writer })) ? check : refused;
}

/**
 * Writes the child `change` makes of the stored record, only while it holds the invariant (a child
 * who writes alone implies an owner PIN). Read, check and write share one transaction, so neither
 * a PIN removed meanwhile nor a concurrent rename is lost or slips through.
 */
async function putChild(db: Db, id: string, change: (stored: Profile | undefined) => Profile | undefined): Promise<boolean> {
  const tx = db.transaction('profiles', 'readwrite');
  const store = tx.objectStore('profiles');
  const child = change(await store.get(id));
  const allowed = child?.kind === 'child' && (child.writer !== 'child' || !!(await store.get(OWNER_ID))?.pin);
  if (allowed) await store.put(child);
  await tx.done;
  return allowed;
}
