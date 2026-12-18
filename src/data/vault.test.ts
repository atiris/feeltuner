import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { OWNER_ID } from '../domain/profile';
import { openDb } from './db';
import { saveEntry, listRecords } from './entries';
import { savePerson, listPeople } from './people';
import { deviceKey, getRecord, openRecords } from './vault';
import { wipeProfile } from './profiles';
import type { Entry } from '../domain/entry';

const entry = (id: string, note: string): Entry => ({
  id,
  profileId: OWNER_ID,
  kind: 'mind',
  time: 1000,
  feelings: [{ conceptId: 'calm', intensity: 2 }],
  bodyStates: [],
  body: [],
  tag: '',
  note,
  shareLevel: 'private',
});

describe('vault', () => {
  it('stores records as bytes, keeps the index fields clear and reads them back', async () => {
    const db = await openDb('t-vault-roundtrip');
    await saveEntry(db, entry('a', 'žltý dážď'), { hue: 100, valence: 0.5 });
    await savePerson(db, { id: 'p', profileId: OWNER_ID, name: 'Marenka', groups: [] });

    const raw = await db.get('entries', 'a');
    expect(raw).toMatchObject({ id: 'a', profileId: OWNER_ID, time: 1000 });
    expect(raw?.box.data).toBeInstanceOf(Uint8Array);
    expect(JSON.stringify(await db.getAll('entries'))).not.toMatch(/dážď|mind/);
    expect(JSON.stringify(await db.getAll('people'))).not.toContain('Marenka');

    expect((await listRecords(db, OWNER_ID)).map((e) => e.note)).toEqual(['žltý dážď']);
    expect((await listPeople(db, OWNER_ID)).map((p) => p.name)).toEqual(['Marenka']);
    db.close();
  });

  it('seals each record with a fresh nonce and refuses changed bytes and other keys', async () => {
    const db = await openDb('t-vault-tamper');
    await saveEntry(db, entry('a', 'same'), { hue: 100, valence: 0.5 });
    await saveEntry(db, entry('b', 'same'), { hue: 100, valence: 0.5 });
    const [a, b] = [(await db.get('entries', 'a'))!, (await db.get('entries', 'b'))!];
    expect(a.box.iv).not.toEqual(b.box.iv);
    expect(a.box.data).not.toEqual(b.box.data);

    const data = new Uint8Array(a.box.data);
    data[0] = data[0]! ^ 0xff;
    expect(await openRecords(db, [{ ...a, box: { ...a.box, data } }])).toEqual([]);

    // Another profile's device key never opens it.
    const other = await deviceKey(db, 'other');
    await expect(crypto.subtle.decrypt({ name: 'AES-GCM', iv: a.box.iv }, other, a.box.data)).rejects.toThrow();
    db.close();
  });

  it('drops the keys with the profile, so what is left cannot be read', async () => {
    const db = await openDb('t-vault-wipe');
    await saveEntry(db, entry('a', 'gone'), { hue: 100, valence: 0.5 });
    expect(await db.get('keys', OWNER_ID)).toBeTruthy();
    await wipeProfile(db, OWNER_ID);
    expect(await db.get('keys', OWNER_ID)).toBeUndefined();
    expect(await getRecord(db, 'entries', 'a')).toBeUndefined();
    db.close();
  });
});
