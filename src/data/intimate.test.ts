import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { blankIntimate } from '../domain/intimate';
import { OWNER_ID, type Profile } from '../domain/profile';
import { openDb } from './db';
import {
  deleteIntimate,
  hasIntimate,
  listIntimate,
  saveIntimate,
  unlockIntimate,
  wipeIntimate,
} from './intimate';
import { clearPin, saveProfile, setPin } from './profiles';
import { getNeedsStatus, setNeedsStatus } from './share';

const owner: Profile = { id: OWNER_ID, name: '', kind: 'owner', hue: 200, level: 'full', createdAt: 1 };

describe('intimate diary', () => {
  it('round-trips entries and stores nothing readable', async () => {
    const db = await openDb('t-intimate');
    const key = await unlockIntimate(db, '1234');
    await saveIntimate(db, key, { ...blankIntimate('a', 10), note: 'secret words', desire: 5 });
    await saveIntimate(db, key, { ...blankIntimate('b', 20), closeness: 1 });
    const raw = JSON.stringify(await db.getAll('intimate'));
    expect(raw).not.toContain('secret');
    const list = await listIntimate(db, await unlockIntimate(db, '1234'));
    expect(list.map((e) => e.id)).toEqual(['b', 'a']);
    expect(list[1]).toMatchObject({ note: 'secret words', desire: 5 });
    await deleteIntimate(db, 'b');
    expect(await listIntimate(db, key)).toHaveLength(1);
    db.close();
  });

  it('refuses a wrong PIN and keeps entries across a PIN change', async () => {
    const db = await openDb('t-intimate-pin');
    const key = await unlockIntimate(db, '1234');
    await saveIntimate(db, key, { ...blankIntimate('a', 1), note: 'kept' });
    await expect(unlockIntimate(db, '9999')).rejects.toThrow();
    await saveProfile(db, owner);
    expect(await setPin(db, OWNER_ID, '1234')).toBe(true);
    expect(await clearPin(db, OWNER_ID)).toBe(false);
    expect(await setPin(db, OWNER_ID, '4321', '1234')).toBe(true);
    await expect(unlockIntimate(db, '1234')).rejects.toThrow();
    expect((await listIntimate(db, await unlockIntimate(db, '4321')))[0]?.note).toBe('kept');
    db.close();
  });

  it('skips tampered records and wipes everything', async () => {
    const db = await openDb('t-intimate-wipe');
    const key = await unlockIntimate(db, '1234');
    await saveIntimate(db, key, blankIntimate('a', 1));
    const rec = (await db.get('intimate', 'a'))!;
    await db.put('intimate', { ...rec, data: rec.data.slice(0, -4) + 'AAAA' });
    expect(await listIntimate(db, key)).toEqual([]);
    expect(await hasIntimate(db)).toBe(true);
    await wipeIntimate(db);
    expect(await hasIntimate(db)).toBe(false);
    db.close();
  });
});

describe('needs status', () => {
  it('stores, cleans and clears the current status', async () => {
    const db = await openDb('t-status');
    await setNeedsStatus(db, 'p', ['words', 'touch'], 5);
    expect(await getNeedsStatus(db, 'p')).toEqual({ needs: ['touch', 'words'], time: 5 });
    await setNeedsStatus(db, 'p', []);
    expect(await getNeedsStatus(db, 'p')).toBeNull();
    db.close();
  });
});
