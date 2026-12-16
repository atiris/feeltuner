import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { blankIntimate } from '../domain/intimate';
import { OWNER_ID, type Profile } from '../domain/profile';
import { openDb } from './db';
import { deleteIntimate, listIntimate, saveIntimate, wipeIntimate } from './intimate';
import { LockedError, dropKey, hasKey, hasPrivate } from './private-store';
import { clearPin, saveProfile, setPin, unlockProfile } from './profiles';
import { getNeedsStatus, setNeedsStatus } from './share';

const owner: Profile = { id: OWNER_ID, name: '', kind: 'owner', hue: 200, level: 'full', createdAt: 1 };

afterEach(() => dropKey());

describe('private records', () => {
  it('stay plain without a PIN and are sealed, never readable, with one', async () => {
    const db = await openDb('t-private-plain');
    await saveProfile(db, owner);
    await saveIntimate(db, OWNER_ID, { ...blankIntimate('a', 10), note: 'secret words', desire: 5 });
    expect(JSON.stringify(await db.getAll('private'))).toContain('secret words');

    // Setting a PIN seals what was plain; holding the new key is the caller's choice.
    expect(await setPin(db, OWNER_ID, '1234')).not.toBeNull();
    expect(JSON.stringify(await db.getAll('private'))).not.toContain('secret');
    expect(hasKey(OWNER_ID)).toBe(false);
    await expect(listIntimate(db, OWNER_ID)).rejects.toBeInstanceOf(LockedError);
    await expect(saveIntimate(db, OWNER_ID, blankIntimate('b', 20))).rejects.toBeInstanceOf(LockedError);

    expect((await unlockProfile(db, OWNER_ID, '0000')).ok).toBe(false);
    expect(hasKey(OWNER_ID)).toBe(false);
    expect((await unlockProfile(db, OWNER_ID, '1234')).ok).toBe(true);
    await saveIntimate(db, OWNER_ID, { ...blankIntimate('b', 20), closeness: 1 });
    const list = await listIntimate(db, OWNER_ID);
    expect(list.map((e) => e.id)).toEqual(['b', 'a']);
    expect(list[1]).toMatchObject({ note: 'secret words', desire: 5 });
    await deleteIntimate(db, 'b');
    expect(await listIntimate(db, OWNER_ID)).toHaveLength(1);
    db.close();
  });

  it('re-encrypts on a PIN change and turns plain when the PIN goes', async () => {
    const db = await openDb('t-private-change');
    await saveProfile(db, owner);
    await setPin(db, OWNER_ID, '1234');
    await unlockProfile(db, OWNER_ID, '1234');
    await saveIntimate(db, OWNER_ID, { ...blankIntimate('a', 1), note: 'kept' });
    const before = JSON.stringify(await db.get('private', 'a'));

    expect(await setPin(db, OWNER_ID, '4321')).toBeNull();
    expect(await setPin(db, OWNER_ID, '4321', '9999')).toBeNull();
    expect(await setPin(db, OWNER_ID, '4321', '1234')).not.toBeNull();
    expect(JSON.stringify(await db.get('private', 'a'))).not.toBe(before);
    // The held key followed the change, so the record still reads.
    expect((await listIntimate(db, OWNER_ID))[0]?.note).toBe('kept');
    dropKey();
    expect((await unlockProfile(db, OWNER_ID, '4321')).ok).toBe(true);
    expect((await listIntimate(db, OWNER_ID))[0]?.note).toBe('kept');

    expect(await clearPin(db, OWNER_ID, '1234')).toBe(false);
    expect(await clearPin(db, OWNER_ID, '4321')).toBe(true);
    expect(hasKey(OWNER_ID)).toBe(false);
    expect(JSON.stringify(await db.getAll('private'))).toContain('kept');
    expect((await listIntimate(db, OWNER_ID))[0]?.note).toBe('kept');
    db.close();
  });

  it('skips tampered records, keeps profiles apart and wipes', async () => {
    const db = await openDb('t-private-wipe');
    await saveProfile(db, owner);
    await saveProfile(db, { ...owner, id: 'other', kind: 'adult' });
    await setPin(db, OWNER_ID, '1234');
    await unlockProfile(db, OWNER_ID, '1234');
    await saveIntimate(db, OWNER_ID, blankIntimate('a', 1));
    await saveIntimate(db, OWNER_ID, blankIntimate('b', 2));
    const rec = (await db.get('private', 'a'))!;
    if (!('sealed' in rec.box)) throw new Error('not sealed');
    await db.put('private', { ...rec, box: { sealed: { ...rec.box.sealed, data: rec.box.sealed.data.slice(0, -4) + 'AAAA' } } });
    expect((await listIntimate(db, OWNER_ID)).map((e) => e.id)).toEqual(['b']);
    // Another profile's record never opens with this key.
    await db.put('private', { ...(await db.get('private', 'b'))!, id: 'c', profileId: 'other' });
    expect(await listIntimate(db, 'other')).toEqual([]);
    await wipeIntimate(db, OWNER_ID);
    expect(await hasPrivate(db, OWNER_ID)).toBe(false);
    expect(await hasPrivate(db, 'other')).toBe(true);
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
