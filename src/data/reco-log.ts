import { RECO_KEEP, parseRecoEvent, type RecoEvent } from '../domain/reco-log';
import { getSetting, recoLogKey, setSetting, type Db } from './db';

/** A profile's recommendation log, oldest first. */
export async function listReco(db: Db, profileId: string): Promise<RecoEvent[]> {
  const raw = await getSetting<unknown>(db, recoLogKey(profileId));
  return (Array.isArray(raw) ? raw : []).flatMap((r) => parseRecoEvent(r) ?? []).filter((e) => e.profileId === profileId);
}

/** Adds or replaces (by id) events of one profile; the newest `RECO_KEEP` stay. */
export async function saveReco(db: Db, profileId: string, events: readonly RecoEvent[]): Promise<void> {
  const mine = events.filter((e) => e.profileId === profileId);
  if (!mine.length) return;
  const ids = new Set(mine.map((e) => e.id));
  const rest = (await listReco(db, profileId)).filter((e) => !ids.has(e.id));
  await setSetting(db, recoLogKey(profileId), [...rest, ...mine].sort((a, b) => a.time - b.time).slice(-RECO_KEEP));
}
