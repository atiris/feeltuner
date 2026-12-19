import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import { newMark } from '../domain/body';
import type { Entry } from '../domain/entry';
import { OWNER_ID } from '../domain/profile';
import {
  collectBackup,
  deriveBackupKey,
  encryptBackup,
  encryptBackupWith,
  isEncryptedBackup,
  mergeBackup,
  plainExport,
  readBackup,
} from './backup';
import { openDb, type Db } from './db';
import { saveEntry, saveEvent, saveRecord, setEntryDeleted } from './entries';
import { getRecord, putRecord } from './vault';
import { dayRecord } from '../domain/day';
import { listIntimate, saveIntimate } from './intimate';
import { dropKey, listDiary, saveDiary } from './private-store';
import { diaryEntry } from '../domain/entry';
import { setNeedsStatus } from './share';
import { saveGroup, savePerson } from './people';
import { intimateEntry } from '../domain/intimate';
import { saveProfile, setPin, unlockProfile } from './profiles';
import { getIdentity, listPairAgain, listPeers, receive, savePeer, sealedSnapshot } from './peers';
import { b64url, exportIdentity, keyId } from '../sync/crypto';
import type { Assembled } from '../sync/qr';

let n = 0;
const fresh = (): Promise<Db> => openDb(`t-backup-${n++}`);

const addTestProfile = (db: Db, id: string, kind: 'owner' | 'child'): Promise<void> =>
  saveProfile(db, { id, name: id, kind, hue: 100, mode: kind === 'child' ? 'simple' : 'complex', createdAt: 1 });

const entry = (id: string, profileId: string, time: number, note = ''): Entry => ({
  id,
  profileId,
  time,
  kind: 'mind',
  feelings: [{ conceptId: 'calm', intensity: 3 }],
  bodyStates: [],
  body: [],
  tag: '',
  note,
  shareLevel: 'private',
});

async function seeded(): Promise<Db> {
  const db = await fresh();
  await addTestProfile(db, OWNER_ID, 'owner');
  await addTestProfile(db, 'kid', 'child');
  await saveEntry(db, entry('a', OWNER_ID, 1000, 'first'), { hue: 100, valence: 0.5 });
  await saveEntry(db, entry('b', 'kid', 2000), { hue: 100, valence: 0.5 });
  await saveEvent(db, { id: 'ev', profileId: OWNER_ID, time: 1500, title: 'Trip', note: '' });
  await setNeedsStatus(db, OWNER_ID, ['words'], 5000);
  return db;
}

describe('backup', () => {
  it('round-trips every profile through an encrypted file into an empty device', async () => {
    const from = await seeded();
    const text = await encryptBackup(await collectBackup(from), 'long enough password');
    expect(isEncryptedBackup(text)).toBe(true);
    expect(text).not.toContain('first');

    const read = await readBackup(text, 'long enough password');
    if (!read.ok) throw new Error('unreadable');
    const to = await fresh();
    const sum = await mergeBackup(to, read.data);
    expect(sum).toMatchObject({ added: 4, updated: 0, skipped: 1, diary: 'none' });
    expect(await to.getAll('entries')).toHaveLength(2);
    expect((await getRecord(to, 'entries', 'a'))?.note).toBe('first');
    expect(await to.get('events', 'ev')).toBeTruthy();
    expect((await to.get('profiles', 'kid'))?.kind).toBe('child');
    expect(await to.get('settings', 'needsNow:default')).toBeTruthy();
    expect(await to.get('settings', 'latestMood:default')).toBeTruthy();
  });

  it('refuses a wrong password and a damaged file', async () => {
    const text = await encryptBackup(await collectBackup(await seeded()), 'long enough password');
    expect(await readBackup(text, 'another password!')).toEqual({ ok: false, reason: 'password' });
    expect(await readBackup('{"nope":1}')).toEqual({ ok: false, reason: 'invalid' });
    expect(await readBackup('not json')).toEqual({ ok: false, reason: 'invalid' });
    const cheap = JSON.stringify({ ...JSON.parse(text), rounds: 1 });
    expect(await readBackup(cheap, 'long enough password')).toEqual({ ok: false, reason: 'invalid' });
  });

  it('encrypts with a key kept from the password; the file opens with the password and gives the key back', async () => {
    const key = await deriveBackupKey('long enough password');
    const data = await collectBackup(await seeded());
    const text = await encryptBackupWith(data, key);
    expect(text).not.toContain('first');
    expect(JSON.parse(text)).toMatchObject({ salt: key.salt, rounds: key.rounds });
    expect(await readBackup(text, 'another password!')).toEqual({ ok: false, reason: 'password' });

    const read = await readBackup(text, 'long enough password');
    if (!read.ok || !read.key) throw new Error('unreadable');
    expect(read.data.entries.map((e) => e.id).sort()).toEqual(['a', 'b']);
    // The key that opened the file encrypts the next one under the same password.
    const again = await readBackup(await encryptBackupWith(data, read.key), 'long enough password');
    expect(again.ok).toBe(true);
  });

  it('a fresh device takes the backup profiles, but never loses its own PIN', async () => {
    const read = await readBackup(await encryptBackup(await collectBackup(await seeded()), 'long enough password'), 'long enough password');
    if (!read.ok) throw new Error('unreadable');
    const to = await fresh();
    expect((await to.get('profiles', OWNER_ID))?.name).toBe('');
    await mergeBackup(to, read.data, { fresh: true });
    expect((await to.get('profiles', OWNER_ID))?.name).toBe(OWNER_ID);

    const pinned = await fresh();
    await setPin(pinned, OWNER_ID, '2468');
    await mergeBackup(pinned, read.data, { fresh: true });
    const owner = await pinned.get('profiles', OWNER_ID);
    expect(owner?.name).toBe('');
    expect(owner?.pin).toBeTruthy();
  });

  it('merges by id: equal skipped, changed updated, a local delete stays', async () => {
    const from = await seeded();
    const data = await collectBackup(from);
    const to = await seeded();
    await putRecord(to, 'entries', entry('a', OWNER_ID, 1000, 'edited here'));
    await setEntryDeleted(to, 'b', true, 9000);
    await putRecord(to, 'entries', entry('c', OWNER_ID, 3000));
    const sum = await mergeBackup(to, data);
    expect(sum).toMatchObject({ added: 0, updated: 1, skipped: 4 });
    expect((await getRecord(to, 'entries', 'a'))?.note).toBe('first');
    expect((await getRecord(to, 'entries', 'b'))?.deletedAt).toBe(9000);
    expect(await getRecord(to, 'entries', 'c')).toBeTruthy();
  });

  it('plain export of one profile has no other profile and never the diary', async () => {
    const db = await seeded();
    const data = await collectBackup(db, { profileId: 'kid', private: true });
    expect(data.profiles.map((p) => p.id)).toEqual(['kid']);
    expect(data.entries.map((e) => e.id)).toEqual(['b']);
    expect(data.private).toBeUndefined();
    const read = await readBackup(plainExport(data));
    expect(read).toMatchObject({ ok: true });
  });

  it('plain export carries no PIN salt or hash', async () => {
    const db = await seeded();
    await setPin(db, OWNER_ID, '1234');
    expect(plainExport(await collectBackup(db))).not.toContain('"pin"');
  });

  it('drops unknown shapes while reading', async () => {
    const text = JSON.stringify({
      format: 'feeltuner-export',
      v: 3,
      profiles: [{ id: 'guest', name: 'x', kind: 'guest', hue: 1, createdAt: 1 }, 42],
      entries: [{ id: 'x' }, { ...entry('ok', 'p', 1), shareLevel: 'bogus', body: 'no' }],
      events: 'no',
    });
    const read = await readBackup(text);
    if (!read.ok) throw new Error('unreadable');
    expect(read.data.profiles).toEqual([]);
    expect(read.data.entries).toHaveLength(1);
    expect(read.data.entries[0]).toMatchObject({ shareLevel: 'private', body: [] });
  });

  it('reads an entry without a kind as mind and a bogus kind the same', async () => {
    const { kind: _, ...old } = entry('old', 'p', 1);
    const text = JSON.stringify({ format: 'feeltuner-export', v: 3, profiles: [], entries: [old, { ...entry('odd', 'p', 2), kind: 'dream' }], events: [] });
    const read = await readBackup(text);
    if (!read.ok) throw new Error('unreadable');
    expect(read.data.entries.map((e) => e.kind)).toEqual(['mind', 'mind']);
  });

  it('carries the sealed diary and the owner PIN to a device without one, and never twice', async () => {
    const from = await seeded();
    await setPin(from, OWNER_ID, '1234');
    await unlockProfile(from, OWNER_ID, '1234');
    await saveIntimate(from, OWNER_ID, intimateEntry('d1', 10, { desire: 3, note: 'only ours' }));
    dropKey();
    const withDiary = await collectBackup(from, { private: true });
    expect(withDiary.private).toHaveLength(1);
    expect(JSON.stringify(withDiary.private)).not.toContain('"note"');
    expect(plainExport(withDiary)).not.toContain('"d1"');
    expect(JSON.stringify(withDiary)).not.toContain('only ours');

    const to = await fresh();
    await addTestProfile(to, OWNER_ID, 'owner');
    expect(await mergeBackup(to, withDiary)).toMatchObject({ diary: 'imported' });
    expect((await unlockProfile(to, OWNER_ID, '1234')).ok).toBe(true);
    expect(await listIntimate(to, OWNER_ID)).toEqual([{ id: 'd1', time: 10, desire: 3, note: 'only ours' }]);
    dropKey();
    expect(await mergeBackup(to, withDiary)).toMatchObject({ diary: 'skipped' });

    const without = await collectBackup(from);
    expect(without.private).toBeUndefined();

    // A device whose owner has its own PIN keeps it: the file's PIN and records stay out.
    const guarded = await fresh();
    await addTestProfile(guarded, OWNER_ID, 'owner');
    await setPin(guarded, OWNER_ID, '5678');
    expect(await mergeBackup(guarded, withDiary)).toMatchObject({ diary: 'skipped' });
    expect((await unlockProfile(guarded, OWNER_ID, '1234')).ok).toBe(false);
    expect((await unlockProfile(guarded, OWNER_ID, '5678')).ok).toBe(true);
    dropKey();
  });

  it('carries diary pages sealed as stored and opens them with the PIN on the new device', async () => {
    const from = await seeded();
    await setPin(from, OWNER_ID, '1234');
    await unlockProfile(from, OWNER_ID, '1234');
    const page = diaryEntry('p1', 10, 10, 'Morning by the lake, quiet and slow.');
    await saveDiary(from, OWNER_ID, page);
    dropKey();
    const data = await collectBackup(from, { private: true });
    expect(data.private?.map((r) => r.kind)).toEqual(['diary']);
    const file = await encryptBackup(data, 'pass-word');
    expect(JSON.stringify(data)).not.toContain('lake');
    expect(plainExport(data)).not.toContain('p1');

    const read = await readBackup(file, 'pass-word');
    if (!read.ok) throw new Error('unreadable');
    const to = await fresh();
    await addTestProfile(to, OWNER_ID, 'owner');
    expect(await mergeBackup(to, read.data)).toMatchObject({ diary: 'imported' });
    await expect(listDiary(to, OWNER_ID)).rejects.toThrow();
    expect((await unlockProfile(to, OWNER_ID, '1234')).ok).toBe(true);
    expect(await listDiary(to, OWNER_ID)).toEqual([page]);
    dropKey();
  });

  it('carries the kinds, body and day data, and the day areas through an export', async () => {
    const from = await fresh();
    await saveProfile(from, { id: OWNER_ID, name: 'me', kind: 'owner', hue: 1, mode: 'complex', dayAreas: ['overall', 'me'], createdAt: 1 });
    const body: Entry = {
      ...entry('body', OWNER_ID, 3000),
      kind: 'body',
      feelings: [],
      body: [{ ...newMark('back'), sensations: ['ache'], pain: 4 }],
      sleepHours: 6.5,
      sleepQuality: 2,
      energy: 3,
    };
    const day = dayRecord(OWNER_ID, '2026-12-16', [{ area: 'overall', value: 7, note: 'good' }, { area: 'me', value: 5 }], 4000);
    day.anchor = 'Coffee in the sun';
    day.wins = ['Called the bank', 'Walked 20 minutes'];
    day.gratitude = ['My sister'];
    await saveRecord(from, body);
    await saveRecord(from, day);
    const read = await readBackup(plainExport(await collectBackup(from)));
    if (!read.ok) throw new Error('unreadable');
    expect(read.data.entries).toEqual(expect.arrayContaining([body, day]));
    expect(read.data.profiles[0]?.dayAreas).toEqual(['overall', 'me']);

    // A day under another id still lands on its date; a mind without a feeling is dropped.
    const raw = JSON.parse(plainExport(read.data)) as { entries: Record<string, unknown>[] };
    raw.entries.push({ ...day, id: 'forged', ratings: [{ area: 'overall', value: 1 }] }, { ...entry('x', OWNER_ID, 1), feelings: [] });
    const again = await readBackup(JSON.stringify(raw));
    if (!again.ok) throw new Error('unreadable');
    expect(again.data.entries.filter((e) => e.kind === 'day').map((e) => e.id)).toEqual([day.id, day.id]);
    expect(again.data.entries.some((e) => e.id === 'x')).toBe(false);
    const to = await fresh();
    await mergeBackup(to, again.data);
    expect((await getRecord(to, 'entries', day.id))?.ratings).toEqual([{ area: 'overall', value: 1 }]);
  });

  it('carries people, own groups and people records with their atmosphere, and drops a wrong person id', async () => {
    const from = await seeded();
    await savePerson(from, { id: 'mum', profileId: OWNER_ID, name: 'Mum', groups: ['g1', 'family'] });
    await saveGroup(from, { id: 'g1', profileId: OWNER_ID, name: 'Choir' });
    await saveRecord(from, { ...entry('f', OWNER_ID, 3000), kind: 'people', groupId: 'g1', feelings: [], personId: 'mum', atmosphere: { warmth: 4, tension: 9 } as never });
    const read = await readBackup(plainExport(await collectBackup(from)));
    if (!read.ok) throw new Error('unreadable');
    expect(read.data.people).toHaveLength(1);
    const to = await fresh();
    await mergeBackup(to, read.data);
    expect(await getRecord(to, 'people', 'mum')).toMatchObject({ name: 'Mum', groups: ['g1', 'family'] });
    expect((await getRecord(to, 'groups', 'g1'))?.name).toBe('Choir');
    expect(await getRecord(to, 'entries', 'f')).toMatchObject({ kind: 'people', groupId: 'g1', personId: 'mum', atmosphere: { warmth: 4 } });
    expect((await getRecord(to, 'entries', 'f'))?.atmosphere).not.toHaveProperty('tension');
    const only = await collectBackup(from, { profileId: 'kid' });
    expect(only.people).toEqual([]);
  });

  describe('pairings', () => {
    /** Each side stores the other's card, as scanning both codes does. */
    async function pair(a: Db, b: Db, nameOfB: string): Promise<void> {
      for (const [to, from, name] of [[a, b, nameOfB], [b, a, 'Me']] as const) {
        const them = await getIdentity(from, OWNER_ID);
        await savePeer(to, OWNER_ID, { id: them.id, publicKey: them.publicKey, name, hue: 10 }, name);
      }
    }
    const snapshotFor = async (from: Db, name: string): Promise<Assembled> => {
      const peer = (await listPeers(from, OWNER_ID)).find((p) => p.name === name);
      return { kind: 'S', bytes: await sealedSnapshot(from, OWNER_ID, peer!) };
    };

    it('travel in the encrypted backup only, and a restored phone opens what the peer sealed before', async () => {
      const [mine, partner] = [await fresh(), await fresh()];
      await pair(mine, partner, 'Partner');
      const before = await snapshotFor(partner, 'Me');

      const plain = plainExport(await collectBackup(mine));
      expect(plain).not.toContain('Partner');
      expect(Object.keys(JSON.parse(plain) as object)).not.toContain('identities');
      // Keys smuggled into a readable file are not taken either.
      const smuggled = JSON.stringify({ ...JSON.parse(plain), ...(await collectBackup(mine)) });
      const readPlain = await readBackup(smuggled);
      expect(readPlain.ok && (readPlain.data.peers ?? readPlain.data.identities)).toBeUndefined();

      const read = await readBackup(await encryptBackup(await collectBackup(mine), 'long enough password'), 'long enough password');
      if (!read.ok) throw new Error(read.reason);
      const restored = await fresh();
      await mergeBackup(restored, read.data, { fresh: true });
      expect((await getIdentity(restored, OWNER_ID)).id).toBe((await getIdentity(mine, OWNER_ID)).id);
      expect(await receive(restored, OWNER_ID, before)).toMatchObject({ kind: 'snapshot', peer: { name: 'Partner' } });
      expect(await listPairAgain(restored, OWNER_ID)).toEqual([]);
    });

    it('onto a device with its own pairing keep its key; the backup people pair again', async () => {
      const [mine, partner, phone, friend] = [await fresh(), await fresh(), await fresh(), await fresh()];
      await pair(mine, partner, 'Partner');
      await pair(phone, friend, 'Friend');
      const own = (await getIdentity(phone, OWNER_ID)).id;
      const before = await snapshotFor(partner, 'Me');

      const read = await readBackup(await encryptBackup(await collectBackup(mine), 'long enough password'), 'long enough password');
      if (!read.ok) throw new Error(read.reason);
      await mergeBackup(phone, read.data);
      expect((await getIdentity(phone, OWNER_ID)).id).toBe(own);
      expect((await listPeers(phone, OWNER_ID)).map((p) => p.name)).toEqual(['Friend']);
      expect((await listPairAgain(phone, OWNER_ID)).map((p) => p.name)).toEqual(['Partner']);
      expect(await receive(phone, OWNER_ID, before)).toEqual({ kind: 'foreign' });

      // The partner scans this phone's code: what they send now opens, and the mark goes.
      const me = await getIdentity(phone, OWNER_ID);
      await savePeer(partner, OWNER_ID, { id: me.id, publicKey: me.publicKey, name: 'Me again', hue: 10 }, 'Me again');
      expect(await receive(phone, OWNER_ID, await snapshotFor(partner, 'Me again'))).toMatchObject({ kind: 'snapshot' });
      expect((await listPeers(phone, OWNER_ID)).map((p) => p.name).sort()).toEqual(['Friend', 'Partner']);
    });

    it('drops a peer whose id is not its key and a key that does not fit', async () => {
      const [mine, partner] = [await fresh(), await fresh()];
      await pair(mine, partner, 'Partner');
      const data = await collectBackup(mine);
      const other = await exportIdentity(await getIdentity(partner, OWNER_ID));
      const forged = { ...data.peers![0]!, peerId: 'x'.repeat(22), id: `${OWNER_ID}:${'x'.repeat(22)}` };
      // Its id is its own, but the bytes are no curve point.
      const junk = new Uint8Array(65).fill(7);
      const noPoint = { ...data.peers![0]!, peerId: await keyId(junk), id: `${OWNER_ID}:${await keyId(junk)}`, publicKey: b64url(junk) };
      const restored = await fresh();
      await mergeBackup(restored, {
        ...data,
        identities: { [OWNER_ID]: { ...data.identities![OWNER_ID]!, d: other.d } },
        peers: [forged, noPoint],
      });
      expect(await restored.getAll('peers')).toEqual([]);
      expect((await getIdentity(restored, OWNER_ID)).id).not.toBe((await getIdentity(mine, OWNER_ID)).id);
    });
  });
});
