import { cleanNeeds, type Need, type NeedsStatus } from '../domain/share';
import { deleteSetting, getSetting, setSetting, statusKey, type Db } from './db';

/** The needs a profile shows right now, or none. */
export async function getNeedsStatus(db: Db, profileId: string): Promise<NeedsStatus | null> {
  const s = await getSetting<NeedsStatus>(db, statusKey(profileId));
  return s ? { needs: cleanNeeds(s.needs), time: s.time } : null;
}

/** Stores the status; an empty list clears it. */
export async function setNeedsStatus(db: Db, profileId: string, needs: readonly Need[], now = Date.now()): Promise<void> {
  if (needs.length) await setSetting(db, statusKey(profileId), { needs: cleanNeeds(needs), time: now });
  else await deleteSetting(db, statusKey(profileId));
}
