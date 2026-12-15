import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { openDB } from 'idb';
import { DB_VERSION, deleteSetting, getSetting, openDb, setSetting } from './db';

describe('db', () => {
  it('creates all stores at the current schema version', async () => {
    const db = await openDb('t-stores');
    expect(db.version).toBe(DB_VERSION);
    expect([...db.objectStoreNames].sort()).toEqual(
      ['entries', 'events', 'intimate', 'peers', 'profiles', 'settings', 'snapshots'],
    );
    db.close();
  });

  it('upgrades version 4 entries to carry body marks, and round-trips them', async () => {
    const old = await openDB('t-body', 4, {
      upgrade(db) {
        db.createObjectStore('entries', { keyPath: 'id' });
      },
    });
    await old.put('entries', { id: 'a', profileId: 'p', time: 1, feelings: [], bodyStates: [] });
    old.close();
    const db = await openDb('t-body');
    expect((await db.get('entries', 'a'))?.body).toEqual([]);
    const body = [{ region: 'chest' as const, sensation: 'tight' as const, intensity: 4 }];
    await db.put('entries', { ...(await db.get('entries', 'a'))!, body });
    expect((await db.get('entries', 'a'))?.body).toEqual(body);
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
