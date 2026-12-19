import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { cycleDay } from '../domain/cycle';
import { OWNER_ID, type Profile } from '../domain/profile';
import { listCycleDays, saveCycleDay } from './cycle';
import { openDb } from './db';
import { LockedError, dropKey } from './private-store';
import { saveProfile, setPin, unlockProfile } from './profiles';

const owner: Profile = { id: OWNER_ID, name: '', kind: 'owner', hue: 200, mode: 'complex', createdAt: 1 };
const day = (d: string, log: Parameters<typeof cycleDay>[1]) => cycleDay(d, log)!;

afterEach(() => dropKey());

describe('cycle days', () => {
  it('are sealed, one per date, replaced on save, removed when empty and locked with the PIN', async () => {
    const db = await openDb('t-cycle');
    await saveProfile(db, owner);
    await saveCycleDay(db, OWNER_ID, day('2026-03-02', { period: true, flow: 'heavy', symptoms: ['cramps'] }));
    await saveCycleDay(db, OWNER_ID, day('2026-03-01', { period: true }));
    expect(JSON.stringify(await db.getAll('private'))).not.toContain('cramps');
    await saveCycleDay(db, OWNER_ID, day('2026-03-02', { period: true, flow: 'light' }));
    const list = await listCycleDays(db, OWNER_ID);
    expect(list.map((d) => [d.day, d.flow])).toEqual([['2026-03-01', undefined], ['2026-03-02', 'light']]);
    await saveCycleDay(db, OWNER_ID, day('2026-03-02', { period: false }));
    expect(await listCycleDays(db, OWNER_ID)).toHaveLength(1);

    await setPin(db, OWNER_ID, '1234');
    await expect(listCycleDays(db, OWNER_ID)).rejects.toBeInstanceOf(LockedError);
    await unlockProfile(db, OWNER_ID, '1234');
    expect(await listCycleDays(db, OWNER_ID)).toHaveLength(1);
    db.close();
  });
});
