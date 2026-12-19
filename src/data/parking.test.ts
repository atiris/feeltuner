import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { closeThought, parkedThought } from '../domain/parking';
import { OWNER_ID, type Profile } from '../domain/profile';
import { openDb } from './db';
import { deleteParked, getParkNotified, listParked, saveParked, setParkNotified } from './parking';
import { LockedError, deriveKey, dropKey, holdKey } from './private-store';
import { saveProfile, setPin } from './profiles';

const owner: Profile = { id: OWNER_ID, name: '', kind: 'owner', hue: 200, mode: 'complex', createdAt: 1 };

afterEach(() => dropKey());

describe('parked thoughts storage', () => {
  it('seals the text at rest, reads it back only while unlocked and keeps profiles apart', async () => {
    const db = await openDb('t-parking-sealed');
    await saveProfile(db, owner);
    await setPin(db, OWNER_ID, '1234');
    holdKey(OWNER_ID, await deriveKey('1234', (await db.get('profiles', OWNER_ID))!.pin!));
    const a = parkedThought('a', OWNER_ID, 'Zavolať na banku', 10)!;
    const b = parkedThought('b', OWNER_ID, 'kúpiť chlieb', 20)!;
    await saveParked(db, a);
    await saveParked(db, b);

    const stored = await db.get('private', 'a');
    expect(stored?.kind).toBe('parked');
    expect(JSON.stringify(stored)).not.toMatch(/banku/);
    expect((await listParked(db, OWNER_ID)).map((p) => p.id)).toEqual(['b', 'a']);
    expect(await listParked(db, 'other')).toEqual([]);

    const gone = closeThought(a, 'let_go', 30);
    await saveParked(db, gone);
    expect((await listParked(db, OWNER_ID)).find((p) => p.id === 'a')).toEqual(gone);
    expect(JSON.stringify(await db.get('private', 'a'))).not.toMatch(/banku/);

    await deleteParked(db, 'b');
    expect((await listParked(db, OWNER_ID)).map((p) => p.id)).toEqual(['a']);

    dropKey();
    await expect(listParked(db, OWNER_ID)).rejects.toBeInstanceOf(LockedError);
    db.close();
  });

  it('keeps the notified time per profile, 0 when never', async () => {
    const db = await openDb('t-parking-notified');
    expect(await getParkNotified(db, 'p')).toBe(0);
    await setParkNotified(db, 'p', 99);
    expect(await getParkNotified(db, 'p')).toBe(99);
    expect(await getParkNotified(db, 'q')).toBe(0);
    db.close();
  });
});
