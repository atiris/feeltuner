import { parseDiary, type DiaryEntry } from '../domain/entry';
import type { PinRecord } from '../domain/profile';
import {
  fromSealed,
  importAesKey,
  keyFromSecret,
  open as openBase64,
  openSealedBytes,
  seal as sealBase64,
  sealBytes,
  toSealed,
  unb64,
  type Sealed,
  type SealedBytes,
} from './crypto';
import type { Db } from './db';
import { LockedError, looseKey } from './vault';

/**
 * Private data of a profile: partner and intimate records, the sex rating of a day, cycle days, the diary
 * and parked thoughts.
 * Every record is sealed with the profile's private key. Without a PIN that key sits on the
 * device (`keys` store, see `vault.ts`); with a PIN it exists only wrapped by a key derived
 * from the PIN (`PinRecord.wrapped`) and, while the profile is unlocked, in memory. A PIN
 * change or removal only wraps the same key again, no record is re-encrypted.
 * Every private record lives in the `private` store, so a backup can find them all.
 */

export const PRIVATE_KINDS = ['intimate', 'partner', 'daysex', 'cycle', 'diary', 'parked'] as const;
export type PrivateKind = (typeof PRIVATE_KINDS)[number];
export const isPrivateKind = (v: unknown): v is PrivateKind => PRIVATE_KINDS.some((k) => k === v);

export interface PrivateRecord {
  id: string;
  profileId: string;
  kind: PrivateKind;
  box: SealedBytes;
}

/** A record as a backup file carries it: still sealed when its profile has a PIN, else readable. */
export type Box = { sealed: Sealed } | { plain: unknown };

export interface BackedPrivate {
  id: string;
  profileId: string;
  kind: PrivateKind;
  box: Box;
}

const ROUNDS = 210_000;

/** A profile's private key and the salt of the PIN record it came from, so a stale key is noticed. */
export interface ProfileKey {
  key: CryptoKey;
  keySalt: string;
}

const pinKey = (pin: string, keySalt: string): Promise<CryptoKey> => keyFromSecret(pin, unb64(keySalt), ROUNDS);

/** The private key a PIN unwraps (the PIN must have been checked against the record's hash). */
export async function deriveKey(pin: string, record: PinRecord): Promise<ProfileKey> {
  const raw = await openBase64(await pinKey(pin, record.keySalt), record.wrapped);
  return { key: await importAesKey(raw, true), keySalt: record.keySalt };
}

/** The private key wrapped by a PIN, for a `PinRecord`. */
export async function wrapKey(pin: string, keySalt: string, key: CryptoKey): Promise<Sealed> {
  const raw = new Uint8Array(await crypto.subtle.exportKey('raw', key));
  return sealBase64(await pinKey(pin, keySalt), raw);
}

/** The one key in memory: the active, unlocked profile's. */
let held: { profileId: string; key: ProfileKey } | null = null;

export const holdKey = (profileId: string, key: ProfileKey): void => {
  held = { profileId, key };
};

/** Drops the held key, unless it belongs to `keep`. */
export const dropKey = (keep?: string): void => {
  if (keep === undefined || held?.profileId !== keep) held = null;
};

export const hasKey = (profileId: string): boolean => held?.profileId === profileId;

export { LockedError };

const encode = (data: unknown): Uint8Array<ArrayBuffer> => new TextEncoder().encode(JSON.stringify(data));
const decode = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes));

/**
 * The key private data of a profile is sealed with now. Throws while locked; a held key of an
 * older PIN (changed in another tab, a restore) is dropped first.
 */
async function currentKey(db: Db, profileId: string): Promise<CryptoKey> {
  const pin = (await db.get('profiles', profileId))?.pin;
  if (!pin) return looseKey(db, profileId);
  const mine = held?.profileId === profileId ? held.key : null;
  if (mine && mine.keySalt === pin.keySalt) return mine.key;
  if (mine) dropKey();
  throw new LockedError();
}

export async function putPrivate(db: Db, rec: Omit<PrivateRecord, 'box'>, data: unknown): Promise<void> {
  await db.put('private', { ...rec, box: await sealBytes(await currentKey(db, rec.profileId), encode(data)) });
}

const recordsOf = async (db: Db, profileId: string): Promise<PrivateRecord[]> =>
  (await db.getAll('private')).filter((r) => r.profileId === profileId);

/** The readable data of one kind; records the key cannot open are skipped. */
export async function listPrivate(db: Db, profileId: string, kind: PrivateKind): Promise<{ id: string; data: unknown }[]> {
  const key = await currentKey(db, profileId);
  const out: { id: string; data: unknown }[] = [];
  for (const rec of await recordsOf(db, profileId)) {
    if (rec.kind !== kind) continue;
    try {
      out.push({ id: rec.id, data: decode(await openSealedBytes(key, rec.box)) });
    } catch {
      // Changed or sealed with another key: unreadable for good.
    }
  }
  return out;
}

export const deletePrivate = (db: Db, id: string): Promise<void> => db.delete('private', id);

/** Diary pages are private records, sealed with the profile's private key. */
export const saveDiary = (db: Db, profileId: string, entry: DiaryEntry): Promise<void> =>
  putPrivate(db, { id: entry.id, profileId, kind: 'diary' }, entry);

/** Readable diary pages, newest first; throws while the profile is locked. */
export async function listDiary(db: Db, profileId: string): Promise<DiaryEntry[]> {
  return (await listPrivate(db, profileId, 'diary'))
    .flatMap(({ data }) => parseDiary(data) ?? [])
    .sort((a, b) => b.time - a.time);
}

export async function hasPrivate(db: Db, profileId?: string): Promise<boolean> {
  return (await db.getAll('private')).some((r) => profileId === undefined || r.profileId === profileId);
}

/**
 * Every private record of the profiles given, for a backup. A profile with a PIN keeps them
 * sealed (the PIN record travels with the profile and unwraps the same key); one without is
 * opened, so the file's own password is what guards them.
 */
export async function exportPrivate(db: Db, profiles: ReadonlyMap<string, boolean>): Promise<BackedPrivate[]> {
  const out: BackedPrivate[] = [];
  const keys = new Map<string, Promise<CryptoKey>>();
  for (const { box, ...rec } of await db.getAll('private')) {
    const hasPin = profiles.get(rec.profileId);
    if (hasPin === undefined) continue;
    if (hasPin) {
      out.push({ ...rec, box: { sealed: toSealed(box) } });
      continue;
    }
    if (!keys.has(rec.profileId)) keys.set(rec.profileId, looseKey(db, rec.profileId));
    try {
      out.push({ ...rec, box: { plain: decode(await openSealedBytes(await keys.get(rec.profileId)!, box)) } });
    } catch {
      // Unreadable for good: nothing to carry.
    }
  }
  return out;
}

/** A backed-up record sealed for this device: a readable one with the profile's key here. */
export async function sealImported(db: Db, rec: BackedPrivate): Promise<PrivateRecord> {
  const { box, ...rest } = rec;
  if ('sealed' in box) return { ...rest, box: fromSealed(box.sealed) };
  return { ...rest, box: await sealBytes(await looseKey(db, rec.profileId), encode(box.plain)) };
}
