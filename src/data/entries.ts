import { moodOf, type Entry, type KeyEvent, type Mood } from '../domain/entry';
import { deleteSetting, moodKey, setSetting, type Db } from './db';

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
  await db.put('entries', { ...entry });
  await storeMood(db, entry.profileId, mood);
}

/** Live entries of a profile, newest first. */
export async function listEntries(db: Db, profileId: string, range: Range = {}): Promise<Entry[]> {
  const all = await db.getAllFromIndex('entries', 'byTime', bound(range));
  return all.filter((e) => e.profileId === profileId && e.deletedAt === undefined).reverse();
}

/** The mood of the profile's latest live entry, or null when it has none. */
export async function latestMood(db: Db, profileId: string): Promise<Mood | null> {
  const [latest] = await listEntries(db, profileId);
  return latest ? moodOf(latest.feelings) : null;
}

/** Stores an edited entry and re-derives the drop's mood from the latest one. */
export async function updateEntry(db: Db, entry: Entry): Promise<Mood | null> {
  await db.put('entries', { ...entry });
  const mood = await latestMood(db, entry.profileId);
  await storeMood(db, entry.profileId, mood);
  return mood;
}

/** Soft delete (`deleted` true) or its undo; returns the drop's new mood. */
export async function setEntryDeleted(db: Db, id: string, deleted: boolean, now = Date.now()): Promise<Mood | null> {
  const entry = await db.get('entries', id);
  if (!entry) return null;
  if (deleted) entry.deletedAt = now;
  else delete entry.deletedAt;
  await db.put('entries', entry);
  const mood = await latestMood(db, entry.profileId);
  await storeMood(db, entry.profileId, mood);
  return mood;
}

/** Live key events of a profile, newest first. */
export async function listEvents(db: Db, profileId: string, range: Range = {}): Promise<KeyEvent[]> {
  const all = await db.getAllFromIndex('events', 'byTime', bound(range));
  return all.filter((e) => e.profileId === profileId && e.deletedAt === undefined).reverse();
}

export async function saveEvent(db: Db, event: KeyEvent): Promise<void> {
  await db.put('events', { ...event });
}

export async function setEventDeleted(db: Db, id: string, deleted: boolean, now = Date.now()): Promise<void> {
  const event = await db.get('events', id);
  if (!event) return;
  if (deleted) event.deletedAt = now;
  else delete event.deletedAt;
  await db.put('events', event);
}
