import type { Entry } from '../domain/entry';
import { setSetting, type Db } from './db';

/** The latest entry's color and valence, kept in settings for the drop's tint and face. */
export interface Mood {
  hue: number;
  valence: number;
}

export async function saveEntry(db: Db, entry: Entry, mood: Mood): Promise<void> {
  await db.put('entries', { ...entry });
  await setSetting(db, 'latestMood', mood);
}
