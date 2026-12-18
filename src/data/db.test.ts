import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { openDB } from 'idb';
import { DB_VERSION, deleteSetting, getSetting, openDb, setSetting } from './db';

describe('db', () => {
  it('creates all stores at the current schema version', async () => {
    const db = await openDb('t-stores');
    expect(db.version).toBe(DB_VERSION);
    expect([...db.objectStoreNames].sort()).toEqual(
      ['entries', 'events', 'groups', 'keys', 'peers', 'people', 'private', 'profiles', 'settings', 'snapshots', 'storage', 'talks'],
    );
    db.close();
  });

  it('drops an older database and starts afresh with the owner profile', async () => {
    const old = await openDB('t-old', 7, {
      upgrade(db) {
        db.createObjectStore('entries', { keyPath: 'id' });
      },
    });
    await old.put('entries', { id: 'a' });
    old.close();
    const db = await openDb('t-old');
    expect(await db.getAll('entries')).toEqual([]);
    expect((await db.getAll('profiles')).map((x) => x.id)).toEqual(['default']);
    db.close();
  });

  it('round-trips settings', async () => {
    const db = await openDb('t-settings');
    expect(await getSetting(db, 'language')).toBeUndefined();
    await setSetting(db, 'language', 'sk');
    expect(await getSetting<string>(db, 'language')).toBe('sk');
    await setSetting(db, 'language', 'en');
    expect(await getSetting<string>(db, 'language')).toBe('en');
    await deleteSetting(db, 'language');
    expect(await getSetting(db, 'language')).toBeUndefined();
    db.close();
  });
});
