import { openDB, type DBSchema, type IDBPDatabase, type IDBPTransaction, type StoreNames } from 'idb';
import { cleanAreas, cleanOther } from '../domain/area';
import { cleanMarks } from '../domain/body';
import type { Entry, KeyEvent } from '../domain/entry';
import { OWNER_ID, type Profile } from '../domain/profile';
import type { Sealed } from './crypto';
import type { Peer, ReceivedSnapshot } from './peers';
import type { TalkMessage } from './talks';

export const DB_NAME = 'feeltuner';
export const DB_VERSION = 7;

export interface SettingRecord {
  key: string;
  value: unknown;
}

interface IdRecord {
  id: string;
}

export interface FeelTunerDB extends DBSchema {
  profiles: { key: string; value: Profile };
  entries: { key: string; value: Entry; indexes: { byTime: number } };
  events: { key: string; value: KeyEvent; indexes: { byTime: number } };
  settings: { key: string; value: SettingRecord };
  /** Intimate diary entries, each an AES-GCM sealed JSON; nothing readable outside. */
  intimate: { key: string; value: IdRecord & Sealed };
  /** Paired people of a profile, keyed `<profileId>:<peerId>`. */
  peers: { key: string; value: Peer };
  /** The latest snapshot received from each peer, keyed like the peer. */
  snapshots: { key: string; value: ReceivedSnapshot };
  /** Talk requests, answers and help calls with paired people, both directions. */
  talks: { key: string; value: TalkMessage };
}

export type Db = IDBPDatabase<FeelTunerDB>;

/** One upgrade function per schema version; index = target version - 1. */
type Upgrade = IDBPTransaction<FeelTunerDB, StoreNames<FeelTunerDB>[], 'versionchange'>;
const migrations: ((db: Db, tx: Upgrade) => void | Promise<void>)[] = [
  (db) => {
    db.createObjectStore('profiles', { keyPath: 'id' });
    db.createObjectStore('entries', { keyPath: 'id' });
    db.createObjectStore('events', { keyPath: 'id' });
    db.createObjectStore('settings', { keyPath: 'key' });
    db.createObjectStore('peers', { keyPath: 'id' });
    db.createObjectStore('snapshots', { keyPath: 'id' });
  },
  (_db, tx) => {
    tx.objectStore('entries').createIndex('byTime', 'time');
    tx.objectStore('events').createIndex('byTime', 'time');
  },
  // Profiles: the device's existing data becomes the owner's.
  async (_db, tx) => {
    const settings = tx.objectStore('settings');
    const mood = await settings.get('latestMood');
    const kids = await settings.get('kids');
    const hand = await settings.get('handedness');
    const lang = await settings.get('language');
    await tx.objectStore('profiles').put({
      id: OWNER_ID,
      name: '',
      kind: 'owner',
      hue: 200,
      level: kids?.value === true ? 'core' : 'full',
      ...(hand ? { handedness: hand.value as 'left' | 'right' } : {}),
      ...(lang ? { language: lang.value as 'auto' | 'en' | 'sk' } : {}),
      createdAt: Date.now(),
    });
    if (mood) await settings.put({ key: moodKey(OWNER_ID), value: mood.value });
    for (const key of ['latestMood', 'kids', 'handedness', 'language']) await settings.delete(key);
  },
  (db) => {
    db.createObjectStore('intimate', { keyPath: 'id' });
  },
  // Body map: every entry carries its marks, none before.
  async (_db, tx) => {
    const entries = tx.objectStore('entries');
    for (let cursor = await entries.openCursor(); cursor; cursor = await cursor.continue()) {
      await cursor.update({ ...cursor.value, body: cleanMarks(cursor.value.body) });
    }
  },
  // Life areas: valid ids only; an entry without one stays without, never a guess.
  async (_db, tx) => {
    const entries = tx.objectStore('entries');
    for (let cursor = await entries.openCursor(); cursor; cursor = await cursor.continue()) {
      const { areas: rawAreas, areaOther: rawOther, ...rest } = cursor.value;
      const areas = cleanAreas(rawAreas);
      const areaOther = areas?.includes('other') ? cleanOther(rawOther) : undefined;
      await cursor.update({ ...rest, ...(areas ? { areas } : {}), ...(areaOther ? { areaOther } : {}) });
    }
  },
  // Talk requests, answers and help calls received through a relay or sent to it.
  (db) => {
    db.createObjectStore('talks', { keyPath: 'id' });
  },
];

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

export function openDb(name: string = DB_NAME): Promise<Db> {
  return openDB<FeelTunerDB>(name, DB_VERSION, {
    async upgrade(db, oldVersion, newVersion, tx) {
      for (let v = oldVersion; v < (newVersion ?? DB_VERSION); v++) {
        await migrations[v]?.(db, tx);
      }
    },
  });
}

let shared: Promise<Db> | undefined;

/** The device-wide database, opened once. */
export function getDb(): Promise<Db> {
  shared ??= openDb();
  return shared;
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
