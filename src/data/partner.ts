import { parsePartner, type PartnerEntry } from '../domain/partner';
import type { Db } from './db';
import { deletePrivate, listPrivate, putPrivate } from './private-store';

/** Partner records are private: sealed with the profile key when the profile has a PIN. */
export const savePartner = (db: Db, profileId: string, entry: PartnerEntry): Promise<void> =>
  putPrivate(db, { id: entry.id, profileId, kind: 'partner' }, entry);

/** Readable partner records, newest first; throws while the profile is locked. */
export async function listPartner(db: Db, profileId: string): Promise<PartnerEntry[]> {
  return (await listPrivate(db, profileId, 'partner'))
    .flatMap(({ data }) => parsePartner(data) ?? [])
    .sort((a, b) => b.time - a.time);
}

export const deletePartner = deletePrivate;
