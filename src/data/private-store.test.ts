import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { OWNER_ID, type Profile } from '../domain/profile';
import { openDb } from './db';
import { DIARY_MAX, diaryEntry } from '../domain/entry';
import { LockedError, deriveKey, dropKey, hasKey, holdKey, listDiary, open, saveDiary, seal } from './private-store';
import { saveProfile, setPin } from './profiles';

const owner: Profile = { id: OWNER_ID, name: '', kind: 'owner', hue: 200, level: 'full', createdAt: 1 };

afterEach(() => dropKey());

describe('private store crypto', () => {
  it('round-trips with a fresh nonce per seal and never opens under another PIN record', async () => {
    const db = await openDb('t-private-crypto');
    await saveProfile(db, owner);
    await saveProfile(db, { ...owner, id: 'other', kind: 'adult' });
    await setPin(db, OWNER_ID, '1234');
    await setPin(db, 'other', '1234');
    const mine = (await db.get('profiles', OWNER_ID))!.pin!;
    const theirs = (await db.get('profiles', 'other'))!.pin!;
    expect(mine.keySalt).not.toBe(mine.salt);

    holdKey(OWNER_ID, await deriveKey('1234', mine));
    const data = { note: 'žltá', n: [1, 2] };
    const a = await seal(db, OWNER_ID, data);
    const b = await seal(db, OWNER_ID, data);
    if (!('sealed' in a) || !('sealed' in b)) throw new Error('not sealed');
    expect(a.sealed.iv).not.toBe(b.sealed.iv);
    expect(a.sealed.data).not.toBe(b.sealed.data);
    expect(await open(OWNER_ID, a)).toEqual(data);

    // A PIN changed elsewhere (another tab) leaves the held key stale: it is dropped, never used.
    await setPin(db, OWNER_ID, '4321', '1234');
    holdKey(OWNER_ID, await deriveKey('1234', mine));
    await expect(seal(db, OWNER_ID, data)).rejects.toBeInstanceOf(LockedError);
    expect(hasKey(OWNER_ID)).toBe(false);

    // The same PIN on another profile derives another key: its box does not open.
    holdKey('other', await deriveKey('1234', theirs));
    await expect(open('other', a)).rejects.toThrow();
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
