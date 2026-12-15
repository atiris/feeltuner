import { openDB, type DBSchema, type IDBPDatabase } from 'idb';

export const DB_NAME = 'feeltuner';
export const DB_VERSION = 1;

export interface SettingRecord {
  key: string;
  value: unknown;
}

interface IdRecord {
  id: string;
}

export interface FeelTunerDB extends DBSchema {
  profiles: { key: string; value: IdRecord & Record<string, unknown> };
  entries: { key: string; value: IdRecord & Record<string, unknown> };
  events: { key: string; value: IdRecord & Record<string, unknown> };
  settings: { key: string; value: SettingRecord };
  peers: { key: string; value: IdRecord & Record<string, unknown> };
  snapshots: { key: string; value: IdRecord & Record<string, unknown> };
}

export type Db = IDBPDatabase<FeelTunerDB>;

/** One upgrade function per schema version; index = target version - 1. */
const migrations: ((db: Db) => void)[] = [
  (db) => {
    db.createObjectStore('profiles', { keyPath: 'id' });
    db.createObjectStore('entries', { keyPath: 'id' });
    db.createObjectStore('events', { keyPath: 'id' });
    db.createObjectStore('settings', { keyPath: 'key' });
    db.createObjectStore('peers', { keyPath: 'id' });
    db.createObjectStore('snapshots', { keyPath: 'id' });
  },
];

export function openDb(name: string = DB_NAME): Promise<Db> {
  return openDB<FeelTunerDB>(name, DB_VERSION, {
    upgrade(db, oldVersion, newVersion) {
      for (let v = oldVersion; v < (newVersion ?? DB_VERSION); v++) {
        migrations[v]?.(db);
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
