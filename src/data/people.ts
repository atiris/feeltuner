import type { Person } from '../domain/people';
import type { Db } from './db';

/** The profile's people and groups, in the order they were added by name. */
export async function listPeople(db: Db, profileId: string): Promise<Person[]> {
  const all = await db.getAll('people');
  return all.filter((p) => p.profileId === profileId).sort((a, b) => a.name.localeCompare(b.name));
}

export const savePerson = async (db: Db, person: Person): Promise<void> => {
  await db.put('people', person);
};

/** Removes the person only: records about them stay and read "a deleted person". */
export const deletePerson = (db: Db, id: string): Promise<void> => db.delete('people', id);
