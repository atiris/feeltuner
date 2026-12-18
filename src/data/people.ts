import type { OwnGroup, Person } from '../domain/people';
import type { Db } from './db';
import { listRecordsOf, putRecord } from './vault';

/** The profile's people, by name. */
export async function listPeople(db: Db, profileId: string): Promise<Person[]> {
  const all = await listRecordsOf(db, 'people', profileId);
  return all.sort((a, b) => a.name.localeCompare(b.name));
}

export const savePerson = async (db: Db, person: Person): Promise<void> => {
  await putRecord(db, 'people', person);
};

/** Removes the person only: records about them stay and read "a deleted person". */
export const deletePerson = (db: Db, id: string): Promise<void> => db.delete('people', id);

/** The profile's own groups, by name. */
export async function listGroups(db: Db, profileId: string): Promise<OwnGroup[]> {
  const all = await listRecordsOf(db, 'groups', profileId);
  return all.sort((a, b) => a.name.localeCompare(b.name));
}

export const saveGroup = async (db: Db, group: OwnGroup): Promise<void> => {
  await putRecord(db, 'groups', group);
};

export const deleteGroup = (db: Db, id: string): Promise<void> => db.delete('groups', id);
