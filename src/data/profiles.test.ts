import 'fake-indexeddb/auto';
import { openDB } from 'idb';
import { describe, expect, it } from 'vitest';
import type { Entry } from '../domain/entry';
import { GUEST_ID, OWNER_ID, type Profile } from '../domain/profile';
import { getSetting, moodKey, openDb, type Db } from './db';
import type { Mood } from '../domain/entry';
import { listEntries, listEvents, saveEntry, saveEvent, setEntryDeleted } from './entries';
import {
  addChild,
  checkPin,
  clearPin,
  enterProfile,
  getActiveProfile,
  getProfile,
  listProfiles,
  saveProfile,
  setActiveProfile,
  setPin,
  setWriter,
  startGuest,
} from './profiles';

const entry = (id: string, profileId: string, time = 100): Entry => ({
  id,
  profileId,
  time,
  kind: 'mind',
  feelings: [{ conceptId: 'worry', intensity: 3 }],
  bodyStates: [],
  body: [],
  tag: '',
  note: '',
  shareLevel: 'private',
});

const moodOf = async (db: Db, id: string): Promise<Mood | undefined> => getSetting<Mood>(db, moodKey(id));

const child: Profile = { id: 'ema', name: 'Ema', kind: 'child', hue: 300, mode: 'simple', createdAt: 5 };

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
});

describe('pin', () => {
  it('accepts the right pin, locks after five wrong tries and clears', async () => {
    const db = await openDb('t-pin');
    expect(await setPin(db, OWNER_ID, '12')).toBeNull();
    expect(await setPin(db, OWNER_ID, '1234')).not.toBeNull();
    const stored = (await getProfile(db, OWNER_ID))?.pin;
    expect(stored?.hash).not.toContain('1234');
    expect((await checkPin(db, OWNER_ID, '1234', 1000)).ok).toBe(true);
    for (let i = 0; i < 4; i++) expect((await checkPin(db, OWNER_ID, '0000', 1000)).ok).toBe(false);
    const fifth = await checkPin(db, OWNER_ID, '0000', 1000);
    expect(fifth).toMatchObject({ ok: false, lockedUntil: 31_000 });
    // Even the right pin is refused while locked, and accepted after the delay.
    expect((await checkPin(db, OWNER_ID, '1234', 2000)).ok).toBe(false);
    expect((await checkPin(db, OWNER_ID, '1234', 40_000)).ok).toBe(true);
    expect(await clearPin(db, OWNER_ID, '1234')).toBe(true);
    expect((await getProfile(db, OWNER_ID))?.pin).toBeUndefined();
    db.close();
  });
});

describe('guest mode', () => {
  it('seeds demo data, leaves by a switch that asks a locked profile its pin, and wipes on leaving', async () => {
    const db = await openDb('t-guest');
    await saveEntry(db, entry('secret', OWNER_ID), { hue: 25, valence: 0 });
    await setPin(db, OWNER_ID, '4321');
    const guest = await startGuest(db, 'Demo');
    expect(guest?.id).toBe(GUEST_ID);
    expect((await getActiveProfile(db)).id).toBe(GUEST_ID);
    expect((await listEntries(db, GUEST_ID)).length).toBeGreaterThan(3);
    expect((await listEntries(db, GUEST_ID)).some((e) => e.id === 'secret')).toBe(false);
    expect((await enterProfile(db, OWNER_ID, '0000')).ok).toBe(false);
    expect((await getActiveProfile(db)).id).toBe(GUEST_ID);
    expect((await listEntries(db, GUEST_ID)).length).toBeGreaterThan(3);
    expect((await enterProfile(db, GUEST_ID, '')).ok).toBe(false);
    expect((await enterProfile(db, OWNER_ID, '4321')).ok).toBe(true);
    expect(await listEntries(db, GUEST_ID)).toEqual([]);
    expect(await listEvents(db, GUEST_ID)).toEqual([]);
    expect(await getProfile(db, GUEST_ID)).toBeUndefined();
    expect((await getActiveProfile(db)).id).toBe(OWNER_ID);
    expect((await listEntries(db, OWNER_ID)).map((e) => e.id)).toEqual(['secret']);
    db.close();
  });

  it('never starts while the owner has no pin, and leaving to a child still asks the owner pin', async () => {
    const db = await openDb('t-guest-open');
    expect(await startGuest(db, 'Demo')).toBeNull();
    expect((await getActiveProfile(db)).id).toBe(OWNER_ID);
    await saveProfile(db, child);
    await setPin(db, OWNER_ID, '4321');
    await startGuest(db, 'Demo');
    expect((await enterProfile(db, 'ema', '')).ok).toBe(false);
    expect((await enterProfile(db, 'ema', '4321')).ok).toBe(true);
    expect(await listEntries(db, GUEST_ID)).toEqual([]);
    db.close();
  });
});

describe('owner and children', () => {
  it('only the owner gets a pin; a child the parent writes for comes and goes freely', async () => {
    const db = await openDb('t-household');
    await saveProfile(db, child);
    expect(await setPin(db, 'ema', '1234')).toBeNull();
    expect(await addChild(db, 'Ela', 'child', 10)).toBeNull();
    await setPin(db, OWNER_ID, '4321');
    expect((await enterProfile(db, 'ema', '')).ok).toBe(true);
    expect((await enterProfile(db, OWNER_ID, '')).ok).toBe(false);
    expect((await enterProfile(db, OWNER_ID, '4321')).ok).toBe(true);
    db.close();
  });

  it('a child session cannot choose the first owner pin', async () => {
    const db = await openDb('t-child-pin');
    await saveProfile(db, child);
    expect((await enterProfile(db, 'ema', '')).ok).toBe(true);
    expect(await setPin(db, OWNER_ID, '1234')).toBeNull();
    db.close();
  });

  it('a child who writes alone leaves only with the owner pin, and the owner pin sets who writes', async () => {
    const db = await openDb('t-writer');
    await setPin(db, OWNER_ID, '4321');
    const ela = (await addChild(db, 'Ela', 'child', 10))!;
    await saveProfile(db, child);
    expect((await enterProfile(db, ela.id, '')).ok).toBe(true);
    expect((await enterProfile(db, 'ema', '')).ok).toBe(false);
    expect((await enterProfile(db, 'ema', '4321')).ok).toBe(true);
    expect((await setWriter(db, ela.id, 'parent', '0000')).ok).toBe(false);
    expect((await setWriter(db, ela.id, 'parent', '4321')).ok).toBe(true);
    await setWriter(db, ela.id, 'child', '4321');
    // Removing the owner's PIN hands every child back to a parent writing.
    await clearPin(db, OWNER_ID, '4321');
    expect((await getProfile(db, ela.id))?.writer).toBe('parent');
    db.close();
  });
});
