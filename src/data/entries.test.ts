import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Entry, KeyEvent } from '../domain/entry';
import { getSetting, openDb } from './db';
import { getRecord } from './vault';
import { dayRecord } from '../domain/day';
import {
  getDay,
  latestMood,
  listEntries,
  listEvents,
  listRecords,
  saveEntry,
  saveEvent,
  saveRecord,
  setEntryDeleted,
  setEventDeleted,
  updateEntry,
} from './entries';

const entry = (id: string, time: number, conceptId = 'worry', profileId = 'default'): Entry => ({
  id,
  profileId,
  time,
  kind: 'mind',
  feelings: [{ conceptId, intensity: 3 }],
  bodyStates: [],
  body: [],
  tag: '',
  note: '',
  shareLevel: 'private',
});

describe('records of other kinds', () => {
  it('keeps one day per date and leaves the feelings lists and the mood alone', async () => {
    const db = await openDb('t-kinds');
    await saveEntry(db, entry('a', 100), { hue: 1, valence: 0 });
    await saveRecord(db, dayRecord('default', '2026-12-16', [{ area: 'overall', value: 3 }], 200));
    await saveRecord(db, dayRecord('default', '2026-12-16', [{ area: 'overall', value: 8 }], 300));
    expect((await listRecords(db, 'default')).map((e) => e.kind)).toEqual(['day', 'mind']);
    expect((await listEntries(db, 'default')).map((e) => e.id)).toEqual(['a']);
    expect((await getDay(db, 'default', '2026-12-16'))?.ratings).toEqual([{ area: 'overall', value: 8 }]);
    expect(await latestMood(db, 'default')).not.toBeNull();
    db.close();
  });
});

describe('entries', () => {
  it('lists a profile newest first within a range', async () => {
    const db = await openDb('t-list');
    for (const e of [entry('a', 100), entry('b', 300), entry('c', 200), entry('x', 250, 'worry', 'other')]) {
      await saveEntry(db, e, { hue: 1, valence: 0 });
    }
    expect((await listEntries(db, 'default')).map((e) => e.id)).toEqual(['b', 'c', 'a']);
    expect((await listEntries(db, 'default', { from: 150, to: 250 })).map((e) => e.id)).toEqual(['c']);
    expect((await listEntries(db, 'default', { from: 250 })).map((e) => e.id)).toEqual(['b']);
    db.close();
  });

  it('soft-deletes with undo and keeps the drop mood on the latest live entry', async () => {
    const db = await openDb('t-delete');
    await saveEntry(db, entry('old', 100, 'calm'), { hue: 195, valence: 1 });
    await saveEntry(db, entry('new', 200, 'worry'), { hue: 25, valence: -0.5 });
    const afterDelete = await setEntryDeleted(db, 'new', true);
    expect((await listEntries(db, 'default')).map((e) => e.id)).toEqual(['old']);
    expect(afterDelete?.hue).toBeCloseTo(195, 0);
    expect(await getSetting(db, 'latestMood:default')).toEqual(afterDelete);
    expect((await getRecord(db, 'entries', 'new'))?.deletedAt).toBeTypeOf('number');
    await setEntryDeleted(db, 'new', false);
    expect((await listEntries(db, 'default')).map((e) => e.id)).toEqual(['new', 'old']);
    await setEntryDeleted(db, 'new', true);
    expect(await setEntryDeleted(db, 'old', true)).toBeNull();
    expect(await getSetting(db, 'latestMood:default')).toBeUndefined();
    db.close();
  });

  it('updates an entry in place', async () => {
    const db = await openDb('t-update');
    await saveEntry(db, entry('a', 100), { hue: 25, valence: -0.5 });
    await updateEntry(db, { ...entry('a', 100, 'calm'), note: 'edited' });
    const [only] = await listEntries(db, 'default');
    expect(only?.note).toBe('edited');
    expect(only?.feelings[0]?.conceptId).toBe('calm');
    db.close();
  });
});

describe('events', () => {
  it('lists, pins to an entry and soft-deletes', async () => {
    const db = await openDb('t-events');
    const ev = (id: string, time: number): KeyEvent => ({ id, profileId: 'default', time, title: id, note: '' });
    await saveEvent(db, ev('e1', 100));
    await saveEvent(db, { ...ev('e2', 200), entryId: 'a' });
    expect((await listEvents(db, 'default')).map((e) => e.id)).toEqual(['e2', 'e1']);
    await setEventDeleted(db, 'e2', true);
    expect((await listEvents(db, 'default')).map((e) => e.id)).toEqual(['e1']);
    await setEventDeleted(db, 'e2', false);
    expect(await listEvents(db, 'default', { from: 150 })).toHaveLength(1);
    db.close();
  });
});
