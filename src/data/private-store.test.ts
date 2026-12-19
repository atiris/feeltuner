import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { OWNER_ID, type Profile } from '../domain/profile';
import { openDb } from './db';
import { DIARY_MAX, diaryEntry } from '../domain/entry';
import { openSealedBytes } from './crypto';
import { LockedError, deriveKey, dropKey, hasKey, holdKey, listDiary, listPrivate, putPrivate, saveDiary } from './private-store';
import { saveProfile, setPin } from './profiles';

const owner: Profile = { id: OWNER_ID, name: '', kind: 'owner', hue: 200, mode: 'complex', createdAt: 1 };

afterEach(() => dropKey());

describe('private store crypto', () => {
  it('round-trips with a fresh nonce per seal and never opens under another PIN record', async () => {
    const db = await openDb('t-private-crypto');
    await saveProfile(db, owner);
    await setPin(db, OWNER_ID, '1234');
    // Only the owner has a PIN: the other PIN record is another device's owner.
    const elsewhere = await openDb('t-private-crypto-other');
    await setPin(elsewhere, OWNER_ID, '1234');
    const mine = (await db.get('profiles', OWNER_ID))!.pin!;
    const theirs = (await elsewhere.get('profiles', OWNER_ID))!.pin!;
    elsewhere.close();
    expect(mine.keySalt).not.toBe(mine.salt);

    holdKey(OWNER_ID, await deriveKey('1234', mine));
    const data = { note: 'žltá', n: [1, 2] };
    await putPrivate(db, { id: 'a', profileId: OWNER_ID, kind: 'parked' }, data);
    await putPrivate(db, { id: 'b', profileId: OWNER_ID, kind: 'parked' }, data);
    const [a, b] = [(await db.get('private', 'a'))!, (await db.get('private', 'b'))!];
    expect(a.box.iv).not.toEqual(b.box.iv);
    expect(a.box.data).not.toEqual(b.box.data);
    expect((await listPrivate(db, OWNER_ID, 'parked')).map((r) => r.data)).toEqual([data, data]);

    // A wrong PIN does not unwrap the private key.
    await expect(deriveKey('9999', mine)).rejects.toThrow();

    // A PIN changed elsewhere (another tab) leaves the held key stale: it is dropped, never used.
    await setPin(db, OWNER_ID, '4321', '1234');
    holdKey(OWNER_ID, await deriveKey('1234', mine));
    await expect(putPrivate(db, { id: 'c', profileId: OWNER_ID, kind: 'parked' }, data)).rejects.toBeInstanceOf(LockedError);
    expect(hasKey(OWNER_ID)).toBe(false);

    // The same PIN on another profile wraps another key: it does not open this profile's records.
    const other = await deriveKey('1234', theirs);
    await expect(openSealedBytes(other.key, a.box)).rejects.toThrow();

    // A PIN change wraps the same key again: no record changes, the new PIN opens them.
    expect((await db.get('private', 'a'))!.box).toEqual(a.box);
    holdKey(OWNER_ID, await deriveKey('4321', (await db.get('profiles', OWNER_ID))!.pin!));
    expect(await listPrivate(db, OWNER_ID, 'parked')).toHaveLength(2);
    db.close();
  });

  it('seals diary text at rest and reads it back only while unlocked', async () => {
    const db = await openDb('t-private-diary');
    await saveProfile(db, owner);
    await setPin(db, OWNER_ID, '1234');
    holdKey(OWNER_ID, await deriveKey('1234', (await db.get('profiles', OWNER_ID))!.pin!));
    const page = diaryEntry('d1', 10, 20, `Dnes som bola pri mori.\nŽltá loď. ${'x'.repeat(DIARY_MAX)}`);
    expect(page.text).toHaveLength(DIARY_MAX);
    await saveDiary(db, OWNER_ID, page);

    const stored = await db.get('private', 'd1');
    expect(stored?.kind).toBe('diary');
    expect(JSON.stringify(stored)).not.toMatch(/mori|loď/);
    expect(await listDiary(db, OWNER_ID)).toEqual([page]);

    dropKey();
    await expect(listDiary(db, OWNER_ID)).rejects.toBeInstanceOf(LockedError);
    db.close();
  });
});
