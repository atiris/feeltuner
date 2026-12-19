import { openDB, unwrap, type DBSchema, type IDBPDatabase, type IDBPTransaction, type StoreNames } from 'idb';
import { parseCompass, type CompassRecord } from '../domain/compass';
import { OWNER_ID, type Profile } from '../domain/profile';
import type { PrivateRecord } from './private-store';
import type { Peer } from './peers';
import type { KeyRecord, Vaulted } from './vault';
import type { TokenRecord } from '../storage/oauth';

export const DB_NAME = 'feeltuner';
export const DB_VERSION = 23;

export interface SettingRecord {
  key: string;
  value: unknown;
}

export interface FeelTunerDB extends DBSchema {
  profiles: { key: string; value: Profile };
  /** Records (`Entry`) sealed at rest, see `vault.ts`. */
  entries: { key: string; value: Vaulted; indexes: { byTime: number } };
  /** Key events (`KeyEvent`), sealed. */
  events: { key: string; value: Vaulted; indexes: { byTime: number } };
  settings: { key: string; value: SettingRecord };
  /** Private records of a profile (`private-store.ts`), sealed with its private key. */
  private: { key: string; value: PrivateRecord };
  /** Paired people of a profile (also those restored to pair again), keyed `<profileId>:<peerId>`. */
  peers: { key: string; value: Peer };
  /** The latest snapshot received from each peer (`ReceivedSnapshot`), keyed like the peer; sealed. */
  snapshots: { key: string; value: Vaulted };
  /** Talk requests, answers and help calls with paired people, both directions (`TalkMessage`); sealed. */
  talks: { key: string; value: Vaulted };
  /** People a profile defined under its groups (`Person`), for its people records; local only; sealed. */
  people: { key: string; value: Vaulted };
  /** The groups a profile added to the built-in ones (`OwnGroup`); local only; sealed. */
  groups: { key: string; value: Vaulted };
  /** A profile's record keys (`vault.ts`), keyed by profile; never in a backup. */
  keys: { key: string; value: KeyRecord };
  /** The device owner's own cloud storage connections, keyed by provider; never in a backup or export. */
  storage: { key: string; value: TokenRecord };
}

export type Db = IDBPDatabase<FeelTunerDB>;

/**
 * Alpha: the schema changes freely without a migration. Any older database is dropped and
 * every store is created afresh with the owner's profile; old local data is gone.
 */
function recreate(db: Db, tx: Upgrade): void {
  for (const name of [...db.objectStoreNames]) db.deleteObjectStore(name);
  db.createObjectStore('profiles', { keyPath: 'id' });
  db.createObjectStore('entries', { keyPath: 'id' }).createIndex('byTime', 'time');
  db.createObjectStore('events', { keyPath: 'id' }).createIndex('byTime', 'time');
  db.createObjectStore('settings', { keyPath: 'key' });
  db.createObjectStore('private', { keyPath: 'id' });
  db.createObjectStore('peers', { keyPath: 'id' });
  db.createObjectStore('snapshots', { keyPath: 'id' });
  db.createObjectStore('talks', { keyPath: 'id' });
  db.createObjectStore('people', { keyPath: 'id' });
  db.createObjectStore('groups', { keyPath: 'id' });
  db.createObjectStore('keys', { keyPath: 'profileId' });
  db.createObjectStore('storage', { keyPath: 'provider' });
  void tx.objectStore('profiles').put({ id: OWNER_ID, name: '', kind: 'owner', hue: 200, mode: 'complex', createdAt: Date.now() });
}

type Upgrade = IDBPTransaction<FeelTunerDB, StoreNames<FeelTunerDB>[], 'versionchange'>;

/** Settings key of a profile's latest mood, the tint and face of its drop. */
export const moodKey = (profileId: string): string => `latestMood:${profileId}`;

/** Settings key of a profile's "what helps me now" status. */
export const statusKey = (profileId: string): string => `needsNow:${profileId}`;

/** Settings key of a profile's relay device key. */
export const relayDeviceKey = (profileId: string): string => `relayDevice:${profileId}`;

/** Settings key of a profile's pairing key pair. */
export const identityKey = (profileId: string): string => `syncIdentity:${profileId}`;

/** Settings key of a profile's gentle daily reminder (`Reminder` in `reminder.ts`); absent when off. */
export const reminderKey = (profileId: string): string => `reminder:${profileId}`;

/** Settings key of a profile's skipped anchor rows (`AnchorSkips` in `anchors.ts`). */
export const anchorSkipKey = (profileId: string): string => `anchorSkips:${profileId}`;

/** Settings key of the anchors and wins what-now already showed a profile today. */
export const anchorShownKey = (profileId: string): string => `anchorShown:${profileId}`;

/** Settings key of the latest parked-thought return time a profile was notified about. */
export const parkNotifiedKey = (profileId: string): string => `parkNotified:${profileId}`;

/** Settings key of a profile's weekly compass records (`CompassRecord[]`). */
export const compassKey = (profileId: string): string => `compass:${profileId}`;

/** Settings key of a profile's recommendation log (`RecoEvent[]` in `reco-log.ts`); local only, never shared. */
export const recoLogKey = (profileId: string): string => `recoLog:${profileId}`;

/** The most compass records kept per profile; the oldest go first. */
export const COMPASS_KEEP = 300;

/** A profile's compass records, oldest first. */
export async function listCompass(db: Db, profileId: string): Promise<CompassRecord[]> {
  const raw = await getSetting<unknown>(db, compassKey(profileId));
  return (Array.isArray(raw) ? raw : []).flatMap((r) => parseCompass(r) ?? []).filter((r) => r.profileId === profileId);
}

/** Adds or replaces (by id) a compass record. */
export async function saveCompass(db: Db, record: CompassRecord): Promise<void> {
  const rest = (await listCompass(db, record.profileId)).filter((r) => r.id !== record.id);
  const all = [...rest, record].sort((a, b) => a.time - b.time).slice(-COMPASS_KEEP);
  await setSetting(db, compassKey(record.profileId), all);
}

export function openDb(name: string = DB_NAME): Promise<Db> {
  return openDB<FeelTunerDB>(name, DB_VERSION, {
    upgrade(db, _old, _new, tx) {
      recreate(db, tx);
    },
  });
}

let shared: Promise<Db> | undefined;

/** The device-wide database, opened once. */
export function getDb(): Promise<Db> {
  shared ??= openDb().then(watchWrites);
  return shared;
}

type WriteListener = (stores: string[]) => void;
const writeListeners = new Set<WriteListener>();

/** Calls the listener after each completed write to the device-wide database, with the stores it wrote. */
export function onWrite(listener: WriteListener): () => void {
  writeListeners.add(listener);
  return () => writeListeners.delete(listener);
}

/**
 * Every write, the `db.put` shortcuts included, opens its transaction through `transaction`:
 * an own method on the native database reports each one that completes.
 */
function watchWrites(db: Db): Db {
  const begin = IDBDatabase.prototype.transaction;
  const raw = unwrap(db);
  raw.transaction = function (this: IDBDatabase, ...args: Parameters<typeof begin>): IDBTransaction {
    const tx = begin.apply(this, args);
    if (tx.mode !== 'readonly') {
      const stores = [...tx.objectStoreNames];
      tx.addEventListener('complete', () => writeListeners.forEach((fn) => fn(stores)));
    }
    return tx;
  };
  return db;
}

export async function getSetting<T>(db: Db, key: string): Promise<T | undefined> {
  const rec = await db.get('settings', key);
  return rec?.value as T | undefined;
}

export async function setSetting(db: Db, key: string, value: unknown): Promise<void> {
  await db.put('settings', { key, value });
}

export async function deleteSetting(db: Db, key: string): Promise<void> {
  await db.delete('settings', key);
}
