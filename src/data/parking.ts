import { parseParked, type ParkedThought } from '../domain/parking';
import { getSetting, parkNotifiedKey, setSetting, type Db } from './db';
import { deletePrivate, listPrivate, putPrivate } from './private-store';

/** Parked thoughts are private records: sealed with the profile key when the profile has a PIN. */
export const saveParked = (db: Db, thought: ParkedThought): Promise<void> =>
  putPrivate(db, { id: thought.id, profileId: thought.profileId, kind: 'parked' }, thought);

/** Every readable thought of the profile, newest first; throws while the profile is locked. */
export async function listParked(db: Db, profileId: string): Promise<ParkedThought[]> {
  return (await listPrivate(db, profileId, 'parked'))
    .flatMap(({ data }) => parseParked(data) ?? [])
    .filter((p) => p.profileId === profileId)
    .sort((a, b) => b.created - a.created);
}

export const deleteParked = deletePrivate;

/** The latest return time the profile was already notified about; 0 when never. Local only. */
export async function getParkNotified(db: Db, profileId: string): Promise<number> {
  const v = await getSetting<unknown>(db, parkNotifiedKey(profileId));
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

export const setParkNotified = (db: Db, profileId: string, time: number): Promise<void> =>
  setSetting(db, parkNotifiedKey(profileId), time);
