import { cycleDayLogged, parseCycleDay, type CycleDay } from '../domain/cycle';
import type { Db } from './db';
import { deletePrivate, listPrivate, putPrivate } from './private-store';

/** The id of a profile's cycle record of a date: one per date, so saving again replaces it. */
export const cycleId = (profileId: string, day: string): string => `cycle:${profileId}:${day}`;

/** Stores a logged day sealed with the profile key, or removes the date's record when it holds nothing. */
export async function saveCycleDay(db: Db, profileId: string, entry: CycleDay): Promise<void> {
  const id = cycleId(profileId, entry.day);
  if (!cycleDayLogged(entry)) return deletePrivate(db, id);
  return putPrivate(db, { id, profileId, kind: 'cycle' }, entry);
}

/** Readable days, oldest first; throws while the profile is locked. */
export async function listCycleDays(db: Db, profileId: string): Promise<CycleDay[]> {
  return (await listPrivate(db, profileId, 'cycle'))
    .flatMap(({ data }) => parseCycleDay(data) ?? [])
    .sort((a, b) => a.day.localeCompare(b.day));
}
