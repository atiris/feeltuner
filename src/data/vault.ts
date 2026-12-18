import type { Entry, KeyEvent } from '../domain/entry';
import type { OwnGroup, Person } from '../domain/people';
import { generateAesKey, openSealedBytes, sealBytes, type SealedBytes } from './crypto';
import type { Db } from './db';
import type { ReceivedSnapshot } from './peers';
import type { TalkMessage } from './talks';

/**
 * Records at rest. Every record store except settings, profiles, peers and storage holds only
 * sealed boxes: the record as JSON sealed with the profile's device key, next to the few
 * clear fields indexes and wipes need (`id`, `profileId`, `time`).
 *
 * The device key lives in the `keys` store as a non-extractable `CryptoKey`, made on first
 * use, so a locked profile still shows its city and journal. It stops reading the raw storage
 * (devtools, disk copies, other tools), not someone who opens the app. Private records
 * (`private-store.ts`) are sealed with a second key that a PIN, when set, wraps.
 */

export interface RecordTypes {
  entries: Entry;
  events: KeyEvent;
  talks: TalkMessage;
  snapshots: ReceivedSnapshot;
  people: Person;
  groups: OwnGroup;
}

export type VaultStore = keyof RecordTypes;

export interface Vaulted {
  id: string;
  profileId: string;
  /** Clear only for the time index. */
  time?: number;
  box: SealedBytes;
}

/** A profile's keys: the device key always, the private key only while it has no PIN. */
export interface KeyRecord {
  profileId: string;
  device?: CryptoKey;
  private?: CryptoKey;
}

/** Thrown when private data of a profile with a PIN is touched while it is locked. */
export class LockedError extends Error {
  constructor() {
    super('profile locked');
  }
}

/** A profile's key of one kind, made and stored on first use. */
async function ensureKey(db: Db, profileId: string, field: 'device' | 'private', extractable: boolean): Promise<CryptoKey> {
  const have = (await db.get('keys', profileId))?.[field];
  if (have) return have;
  const fresh = await generateAesKey(extractable);
  // The check and the write share one transaction, so two callers end up with the same key.
  const tx = db.transaction(['keys', 'profiles'], 'readwrite');
  // A PIN set meanwhile has wrapped the private key: a loose copy must never appear beside it.
  if (field === 'private' && (await tx.objectStore('profiles').get(profileId))?.pin) throw new LockedError();
  const rec = (await tx.objectStore('keys').get(profileId)) ?? { profileId };
  const key = rec[field] ?? fresh;
  await tx.objectStore('keys').put({ ...rec, [field]: key });
  await tx.done;
  return key;
}

export const deviceKey = (db: Db, profileId: string): Promise<CryptoKey> => ensureKey(db, profileId, 'device', false);

/** The private key of a profile without a PIN; extractable, so a PIN can wrap it later. */
export const looseKey = (db: Db, profileId: string): Promise<CryptoKey> => ensureKey(db, profileId, 'private', true);

const encode = (data: unknown): Uint8Array<ArrayBuffer> => new TextEncoder().encode(JSON.stringify(data));
const decode = (bytes: Uint8Array): unknown => JSON.parse(new TextDecoder().decode(bytes));

export async function sealRecord<S extends VaultStore>(key: CryptoKey, rec: RecordTypes[S]): Promise<Vaulted> {
  const { time } = rec as { time?: unknown };
  return {
    id: rec.id,
    profileId: rec.profileId,
    ...(typeof time === 'number' ? { time } : {}),
    box: await sealBytes(key, encode(rec)),
  };
}

/** Opens records in one go; the key of each profile is fetched once, an unreadable record is left out. */
export async function openRecords<S extends VaultStore>(db: Db, vaulted: readonly Vaulted[]): Promise<RecordTypes[S][]> {
  const keys = new Map<string, Promise<CryptoKey>>();
  const key = (profileId: string): Promise<CryptoKey> => {
    if (!keys.has(profileId)) keys.set(profileId, deviceKey(db, profileId));
    return keys.get(profileId)!;
  };
  const opened = await Promise.all(
    vaulted.map(async (v): Promise<RecordTypes[S] | null> => {
      try {
        return decode(await openSealedBytes(await key(v.profileId), v.box)) as RecordTypes[S];
      } catch {
        return null;
      }
    }),
  );
  return opened.filter((r) => r !== null) as RecordTypes[S][];
}

export async function putRecord<S extends VaultStore>(db: Db, store: S, rec: RecordTypes[S]): Promise<void> {
  await db.put(store, await sealRecord(await deviceKey(db, rec.profileId), rec));
}

export async function getRecord<S extends VaultStore>(db: Db, store: S, id: string): Promise<RecordTypes[S] | undefined> {
  const v = await db.get(store, id);
  return v ? (await openRecords<S>(db, [v]))[0] : undefined;
}

/** A profile's records of a store, in key order. */
export async function listRecordsOf<S extends VaultStore>(db: Db, store: S, profileId: string): Promise<RecordTypes[S][]> {
  return openRecords<S>(db, (await db.getAll(store)).filter((v) => v.profileId === profileId));
}

/** Every record of a store, of all profiles. */
export async function listAllRecords<S extends VaultStore>(db: Db, store: S): Promise<RecordTypes[S][]> {
  return openRecords<S>(db, await db.getAll(store));
}

/** A profile's records of a store with a time index, in time order. */
export async function listByTime<S extends 'entries' | 'events'>(
  db: Db,
  store: S,
  profileId: string,
  range: IDBKeyRange | undefined,
): Promise<RecordTypes[S][]> {
  return openRecords<S>(db, (await db.getAllFromIndex(store, 'byTime', range)).filter((v) => v.profileId === profileId));
}
