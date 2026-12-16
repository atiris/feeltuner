import { parseIntimate, type IntimateEntry } from '../domain/intimate';
import type { Db } from './db';
import { deletePrivate, listPrivate, putPrivate } from './private-store';

/** Intimate entries are private records: sealed with the profile key when the profile has a PIN. */
export const saveIntimate = (db: Db, profileId: string, entry: IntimateEntry): Promise<void> =>
  putPrivate(db, { id: entry.id, profileId, kind: 'intimate' }, entry);

/** Readable entries, newest first; throws while the profile is locked. */
export async function listIntimate(db: Db, profileId: string): Promise<IntimateEntry[]> {
  return (await listPrivate(db, profileId, 'intimate'))
    .flatMap(({ data }) => parseIntimate(data) ?? [])
    .sort((a, b) => b.time - a.time);
}

export const deleteIntimate = deletePrivate;

/** Erases every intimate entry of a profile. */
export async function wipeIntimate(db: Db, profileId: string): Promise<void> {
  const tx = db.transaction('private', 'readwrite');
  for (const rec of await tx.store.getAll()) {
    if (rec.profileId === profileId && rec.kind === 'intimate') await tx.store.delete(rec.id);
  }
  await tx.done;
}
