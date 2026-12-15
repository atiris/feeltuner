import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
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
