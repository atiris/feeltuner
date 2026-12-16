import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';
import type { Entry } from '../domain/entry';
import { GUEST_ID, OWNER_ID, type Profile } from '../domain/profile';
import { getSetting, moodKey, openDb, type Db } from './db';
import type { Mood } from '../domain/entry';
import { listEntries, listEvents, saveEntry, saveEvent, setEntryDeleted } from './entries';
import {
  checkPin,
  clearPin,
  endGuest,
  getActiveProfile,
  getProfile,
  listProfiles,
  saveProfile,
  setActiveProfile,
  setPin,
  startGuest,
} from './profiles';

const entry = (id: string, profileId: string, time = 100): Entry => ({
  id,
  profileId,
  time,
  feelings: [{ conceptId: 'worry', intensity: 3 }],
  bodyStates: [],
  body: [],
  tag: '',
  note: '',
  shareLevel: 'private',
});

const moodOf = async (db: Db, id: string): Promise<Mood | undefined> => getSetting<Mood>(db, moodKey(id));

const child: Profile = { id: 'ema', name: 'Ema', kind: 'child', hue: 300, level: 'core', createdAt: 5 };

describe('profile scoping', () => {
  it('keeps entries, events and the drop mood of two profiles apart', async () => {
    const db = await openDb('t-scope');
    await saveProfile(db, child);
    await saveEntry(db, entry('mine', OWNER_ID), { hue: 25, valence: -0.5 });
    await saveEntry(db, entry('hers', 'ema'), { hue: 195, valence: 1 });
    await saveEvent(db, { id: 'ev', profileId: 'ema', time: 1, title: 'x', note: '' });
    expect((await listEntries(db, OWNER_ID)).map((e) => e.id)).toEqual(['mine']);
    expect((await listEntries(db, 'ema')).map((e) => e.id)).toEqual(['hers']);
    expect(await listEvents(db, OWNER_ID)).toEqual([]);
    expect((await moodOf(db, OWNER_ID))?.hue).toBe(25);
    expect((await moodOf(db, 'ema'))?.hue).toBe(195);
    await setEntryDeleted(db, 'hers', true);
    expect(await moodOf(db, 'ema')).toBeUndefined();
    expect((await moodOf(db, OWNER_ID))?.hue).toBe(25);
    db.close();
  });

  it('starts with the owner as the active profile', async () => {
    const db = await openDb('t-owner');
    expect((await listProfiles(db)).map((p) => p.id)).toEqual([OWNER_ID]);
    expect((await getActiveProfile(db)).kind).toBe('owner');
    await setActiveProfile(db, 'gone');
    expect((await getActiveProfile(db)).id).toBe(OWNER_ID);
    db.close();
  });

  it('moves a version 2 database to the owner profile', async () => {
    const old = await openDB('t-v2', 2, {
      upgrade(db) {
        for (const s of ['profiles', 'entries', 'events', 'peers', 'snapshots']) db.createObjectStore(s, { keyPath: 'id' });
        db.createObjectStore('settings', { keyPath: 'key' });
      },
    });
    await old.put('settings', { key: 'latestMood', value: { hue: 10, valence: 0 } });
    await old.put('settings', { key: 'kids', value: true });
    old.close();
    const db = await openDb('t-v2');
    expect((await getProfile(db, OWNER_ID))?.level).toBe('core');
    expect((await moodOf(db, OWNER_ID))?.hue).toBe(10);
    expect(await getSetting(db, 'latestMood')).toBeUndefined();
    db.close();
  });
});

describe('pin', () => {
  it('accepts the right pin, locks after five wrong tries and clears', async () => {
    const db = await openDb('t-pin');
    expect(await setPin(db, OWNER_ID, '12')).toBe(false);
    expect(await setPin(db, OWNER_ID, '1234')).toBe(true);
    const stored = (await getProfile(db, OWNER_ID))?.pin;
    expect(stored?.hash).not.toContain('1234');
    expect((await checkPin(db, OWNER_ID, '1234', 1000)).ok).toBe(true);
    for (let i = 0; i < 4; i++) expect((await checkPin(db, OWNER_ID, '0000', 1000)).ok).toBe(false);
    const fifth = await checkPin(db, OWNER_ID, '0000', 1000);
    expect(fifth).toMatchObject({ ok: false, lockedUntil: 31_000 });
    // Even the right pin is refused while locked, and accepted after the delay.
    expect((await checkPin(db, OWNER_ID, '1234', 2000)).ok).toBe(false);
    expect((await checkPin(db, OWNER_ID, '1234', 40_000)).ok).toBe(true);
    await clearPin(db, OWNER_ID);
    expect((await getProfile(db, OWNER_ID))?.pin).toBeUndefined();
    db.close();
  });
});

describe('guest mode', () => {
  it('needs an owner pin, seeds demo data and wipes it on exit', async () => {
    const db = await openDb('t-guest');
    await saveEntry(db, entry('secret', OWNER_ID), { hue: 25, valence: 0 });
    expect(await startGuest(db, 'Demo')).toBeNull();
    await setPin(db, OWNER_ID, '4321');
    const guest = await startGuest(db, 'Demo');
    expect(guest?.id).toBe(GUEST_ID);
    expect((await getActiveProfile(db)).id).toBe(GUEST_ID);
    expect((await listEntries(db, GUEST_ID)).length).toBeGreaterThan(3);
    expect((await listEntries(db, GUEST_ID)).some((e) => e.id === 'secret')).toBe(false);
    expect((await endGuest(db, '0000')).ok).toBe(false);
    expect((await listEntries(db, GUEST_ID)).length).toBeGreaterThan(3);
    expect((await endGuest(db, '4321')).ok).toBe(true);
    expect(await listEntries(db, GUEST_ID)).toEqual([]);
    expect(await listEvents(db, GUEST_ID)).toEqual([]);
    expect(await getProfile(db, GUEST_ID)).toBeUndefined();
    expect((await getActiveProfile(db)).id).toBe(OWNER_ID);
    expect((await listEntries(db, OWNER_ID)).map((e) => e.id)).toEqual(['secret']);
    db.close();
  });
});
