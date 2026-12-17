import { getDb } from '../data/db';
import { deleteGroup, deletePerson, listGroups, listPeople, saveGroup, savePerson } from '../data/people';
import { isBuiltinGroup, newGroup, newPerson, type OwnGroup, type Person } from '../domain/people';
import { t, type MessageKey } from './i18n.svelte';
import { activeId } from './session.svelte';

/** The active profile's people and own groups, for the composer, Me and Patterns. */
export const people = $state<{ list: Person[]; groups: OwnGroup[] }>({ list: [], groups: [] });

/** Reads the active profile's people and groups; an unavailable store leaves them empty. */
export async function loadPeople(): Promise<void> {
  try {
    const db = await getDb();
    [people.list, people.groups] = await Promise.all([listPeople(db, activeId()), listGroups(db, activeId())]);
  } catch {
    people.list = [];
    people.groups = [];
  }
}

/** Adds a person under a group; null for an empty name. Throws when the save fails. */
export async function addPerson(name: string, group: string): Promise<Person | null> {
  const person = newPerson(activeId(), name, group);
  if (!person) return null;
  await savePerson(await getDb(), person);
  await loadPeople();
  return person;
}

/** Renames a person; an empty name changes nothing. Throws when the save fails. */
export async function renamePerson(person: Person, name: string): Promise<void> {
  const next = newPerson(person.profileId, name, person.group, person.id);
  if (!next) return;
  await savePerson(await getDb(), next);
  await loadPeople();
}

/** Moves a person to another group; their records keep the group they were written under. */
export async function movePerson(person: Person, group: string): Promise<void> {
  await savePerson(await getDb(), { ...person, group });
  await loadPeople();
}

/** Removes a person; their records stay and read "a deleted person". */
export async function removePerson(id: string): Promise<void> {
  await deletePerson(await getDb(), id);
  await loadPeople();
}

/** Adds an own group; null for an empty name. Throws when the save fails. */
export async function addGroup(name: string): Promise<OwnGroup | null> {
  const group = newGroup(activeId(), name);
  if (!group) return null;
  await saveGroup(await getDb(), group);
  await loadPeople();
  return group;
}

/** Renames an own group; an empty name changes nothing. */
export async function renameGroup(group: OwnGroup, name: string): Promise<void> {
  const next = newGroup(group.profileId, name, group.id);
  if (!next) return;
  await saveGroup(await getDb(), next);
  await loadPeople();
}

/** Removes an own group, only while nobody is in it; false when it still has people. */
export async function removeGroup(id: string): Promise<boolean> {
  if (people.list.some((p) => p.group === id)) return false;
  await deleteGroup(await getDb(), id);
  await loadPeople();
  return true;
}

/** A person's name, or null when the id is no longer defined. */
export const personName = (id: string | undefined): string | null => (id ? (people.list.find((p) => p.id === id)?.name ?? null) : null);

/** A group's name: a built-in one in the app language, an own one as written; null when it is gone. */
export function groupName(id: string | undefined): string | null {
  if (!id) return null;
  if (isBuiltinGroup(id)) return t(`group.${id}` as MessageKey);
  return people.groups.find((g) => g.id === id)?.name ?? null;
}
