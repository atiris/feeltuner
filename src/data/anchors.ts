import { cleanSkips, type AnchorSkips } from '../domain/anchors';
import { anchorShownKey, anchorSkipKey, getSetting, setSetting, type Db } from './db';

/** The profile's skipped day-record rows; empty when none. Local only, never in a backup. */
export async function getAnchorSkips(db: Db, profileId: string): Promise<AnchorSkips> {
  return cleanSkips(await getSetting<unknown>(db, anchorSkipKey(profileId)));
}

export const saveAnchorSkips = (db: Db, profileId: string, skips: AnchorSkips): Promise<void> =>
  setSetting(db, anchorSkipKey(profileId), skips);

interface Shown {
  day: string;
  ids: string[];
}

/** The ids of the anchors and wins what-now already showed the profile on `today`. */
export async function getAnchorsShown(db: Db, profileId: string, today: string): Promise<string[]> {
  const v = await getSetting<Shown>(db, anchorShownKey(profileId));
  return v?.day === today && Array.isArray(v.ids) ? v.ids.filter((x) => typeof x === 'string') : [];
}

/** Remembers that the text was shown today, so the next what-now picks another. */
export async function markAnchorShown(db: Db, profileId: string, today: string, id: string): Promise<void> {
  const ids = await getAnchorsShown(db, profileId, today);
  if (!ids.includes(id)) await setSetting(db, anchorShownKey(profileId), { day: today, ids: [...ids, id] } satisfies Shown);
}
