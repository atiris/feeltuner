import { dayEntryId } from '../domain/day';
import { hasFeelings, moodOf, type Entry, type KeyEvent, type Mood } from '../domain/entry';
import { deleteSetting, moodKey, setSetting, type Db } from './db';
import { getRecord, listByTime, putRecord } from './vault';

export interface Range {
  /** Inclusive epoch milliseconds. */
  from?: number;
  to?: number;
}

const bound = (r: Range): IDBKeyRange | undefined => {
  if (r.from !== undefined && r.to !== undefined) return IDBKeyRange.bound(r.from, r.to);
  if (r.from !== undefined) return IDBKeyRange.lowerBound(r.from);
  if (r.to !== undefined) return IDBKeyRange.upperBound(r.to);
  return undefined;
};

/** Writes the latest mood setting, or clears it when there is none. */
export async function storeMood(db: Db, profileId: string, mood: Mood | null): Promise<void> {
  if (mood) await setSetting(db, moodKey(profileId), mood);
  else await deleteSetting(db, moodKey(profileId));
}

export async function saveEntry(db: Db, entry: Entry, mood: Mood): Promise<void> {
  await putRecord(db, 'entries', entry);
  await storeMood(db, entry.profileId, mood);
}

/** Stores a record without a feeling (body, day); the drop's mood stays as it is. */
export async function saveRecord(db: Db, entry: Entry): Promise<void> {
  await putRecord(db, 'entries', entry);
}

/** Live records of every kind of a profile, newest first: the journal, patterns and reminders. */
export async function listRecords(db: Db, profileId: string, range: Range = {}): Promise<Entry[]> {
  const all = await listByTime(db, 'entries', profileId, bound(range));
  return all.filter((e) => e.deletedAt === undefined).reverse();
}

/** Live entries with feelings of a profile, newest first: what the city, the drops and the feeling stats read. */
export async function listEntries(db: Db, profileId: string, range: Range = {}): Promise<Entry[]> {
  return (await listRecords(db, profileId, range)).filter(hasFeelings);
}

/** The profile's live record of the date, when it has one. */
export async function getDay(db: Db, profileId: string, day: string): Promise<Entry | undefined> {
  const rec = await getRecord(db, 'entries', dayEntryId(profileId, day));
  return rec && rec.deletedAt === undefined ? rec : undefined;
}

/** The mood of the profile's latest live entry with feelings, or null when it has none. */
export async function latestMood(db: Db, profileId: string): Promise<Mood | null> {
  const [latest] = await listEntries(db, profileId);
  return latest ? moodOf(latest.feelings) : null;
}

/** Stores an edited entry and re-derives the drop's mood from the latest one. */
export async function updateEntry(db: Db, entry: Entry): Promise<Mood | null> {
  await putRecord(db, 'entries', entry);
  const mood = await latestMood(db, entry.profileId);
  await storeMood(db, entry.profileId, mood);
  return mood;
}

/** Soft delete (`deleted` true) or its undo; returns the drop's new mood. */
export async function setEntryDeleted(db: Db, id: string, deleted: boolean, now = Date.now()): Promise<Mood | null> {
  const entry = await getRecord(db, 'entries', id);
  if (!entry) return null;
  if (deleted) entry.deletedAt = now;
  else delete entry.deletedAt;
  await putRecord(db, 'entries', entry);
  const mood = await latestMood(db, entry.profileId);
  await storeMood(db, entry.profileId, mood);
  return mood;
}

/** Live key events of a profile, newest first. */
export async function listEvents(db: Db, profileId: string, range: Range = {}): Promise<KeyEvent[]> {
  const all = await listByTime(db, 'events', profileId, bound(range));
  return all.filter((e) => e.deletedAt === undefined).reverse();
}

export async function saveEvent(db: Db, event: KeyEvent): Promise<void> {
  await putRecord(db, 'events', event);
}

export async function setEventDeleted(db: Db, id: string, deleted: boolean, now = Date.now()): Promise<void> {
  const event = await getRecord(db, 'events', id);
  if (!event) return;
  if (deleted) event.deletedAt = now;
  else delete event.deletedAt;
  await putRecord(db, 'events', event);
}
