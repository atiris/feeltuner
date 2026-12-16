import { cleanRatings, type DayRating } from '../domain/day';
import type { Db } from './db';
import { deletePrivate, listPrivate, putPrivate } from './private-store';

/** The id of a profile's private "sex" rating of a date: one per date, so saving again replaces it. */
export const daySexId = (profileId: string, day: string): string => `daysex:${profileId}:${day}`;

/** Stores the sex rating of a date privately, or removes it when there is none. */
export async function saveDaySex(db: Db, profileId: string, day: string, rating: DayRating | undefined): Promise<void> {
  const id = daySexId(profileId, day);
  if (!rating) return deletePrivate(db, id);
  return putPrivate(db, { id, profileId, kind: 'daysex' }, { day, rating });
}

/** The private sex rating of a date, when there is one; throws while the profile is locked. */
export async function getDaySex(db: Db, profileId: string, day: string): Promise<DayRating | undefined> {
  const id = daySexId(profileId, day);
  const found = (await listPrivate(db, profileId, 'daysex')).find((r) => r.id === id);
  const raw = (found?.data as { rating?: unknown } | undefined)?.rating;
  return cleanRatings([raw]).find((r) => r.area === 'sex');
}
