import { parseIntimate, type IntimateEntry } from '../domain/intimate';
import { b64, importAesKey, keyFromSecret, open, randomBytes, seal, unb64, type Sealed } from './crypto';
import { getSetting, setSetting, type Db, type SettingRecord } from './db';

/**
 * The diary key is random and stored only wrapped by a key derived from the owner's PIN,
 * so changing the PIN rewraps it and leaves the entries alone.
 */
const KEY_SETTING = 'intimateKey';
const ROUNDS = 210_000;

interface WrappedKey extends Sealed {
  salt: string;
}

const wrapper = (pin: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> => keyFromSecret(pin, salt, ROUNDS);

async function unwrap(db: Db, pin: string): Promise<Uint8Array<ArrayBuffer> | null> {
  const stored = await getSetting<WrappedKey>(db, KEY_SETTING);
  if (!stored) return null;
  return open(await wrapper(pin, unb64(stored.salt)), stored);
}

async function wrap(pin: string, raw: Uint8Array<ArrayBuffer>): Promise<WrappedKey> {
  const salt = randomBytes(16);
  return { salt: b64(salt), ...(await seal(await wrapper(pin, salt), raw)) };
}

/** The diary key for the PIN; the first call creates it. Throws when the PIN does not open an existing diary. */
export async function unlockIntimate(db: Db, pin: string): Promise<CryptoKey> {
  let raw = await unwrap(db, pin);
  if (!raw) {
    raw = randomBytes(32);
    await setSetting(db, KEY_SETTING, await wrap(pin, raw));
  }
  return importAesKey(raw);
}

/**
 * The settings record holding the diary key wrapped with a new PIN (the old PIN must open it),
 * or null when there is no diary key yet. The caller stores it together with the new PIN hash.
 */
export async function rewrappedKey(db: Db, oldPin: string, newPin: string): Promise<SettingRecord | null> {
  const raw = await unwrap(db, oldPin);
  return raw ? { key: KEY_SETTING, value: await wrap(newPin, raw) } : null;
}

export async function saveIntimate(db: Db, key: CryptoKey, entry: IntimateEntry): Promise<void> {
  const sealed = await seal(key, new TextEncoder().encode(JSON.stringify(entry)));
  await db.put('intimate', { id: entry.id, ...sealed });
}

/** Decrypted entries, newest first; records the key cannot open are skipped. */
export async function listIntimate(db: Db, key: CryptoKey): Promise<IntimateEntry[]> {
  const out: IntimateEntry[] = [];
  for (const rec of await db.getAll('intimate')) {
    try {
      const entry = parseIntimate(JSON.parse(new TextDecoder().decode(await open(key, rec))));
      if (entry) out.push(entry);
    } catch {
      // Not openable with this key.
    }
  }
  return out.sort((a, b) => b.time - a.time);
}

export const deleteIntimate = (db: Db, id: string): Promise<void> => db.delete('intimate', id);

export async function hasIntimate(db: Db): Promise<boolean> {
  return (await db.count('intimate')) > 0 || (await getSetting(db, KEY_SETTING)) !== undefined;
}

/** The diary as stored: sealed records and the PIN-wrapped key, readable only with the owner's PIN. */
export interface IntimateBundle {
  records: (Sealed & { id: string })[];
  key: WrappedKey;
}

/** The sealed diary for a backup, or null when there is none. */
export async function exportIntimate(db: Db): Promise<IntimateBundle | null> {
  const key = await getSetting<WrappedKey>(db, KEY_SETTING);
  return key ? { key, records: await db.getAll('intimate') } : null;
}

/** Stores a backed-up diary on a device that has none yet; false when this device already has one. */
export async function importIntimate(db: Db, bundle: IntimateBundle): Promise<boolean> {
  if (await hasIntimate(db)) return false;
  const tx = db.transaction(['intimate', 'settings'], 'readwrite');
  for (const rec of bundle.records) await tx.objectStore('intimate').put(rec);
  await tx.objectStore('settings').put({ key: KEY_SETTING, value: bundle.key });
  await tx.done;
  return true;
}

/** Erases the diary and its key; used before the owner PIN is removed. */
export async function wipeIntimate(db: Db): Promise<void> {
  const tx = db.transaction(['intimate', 'settings'], 'readwrite');
  await tx.objectStore('intimate').clear();
  await tx.objectStore('settings').delete(KEY_SETTING);
  await tx.done;
}
