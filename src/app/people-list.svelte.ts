import { getDb } from '../data/db';
import { deletePerson, listPeople, savePerson } from '../data/people';
import { newPerson, type Circle, type Person } from '../domain/people';
import { activeId } from './session.svelte';

/** The active profile's people and groups, for the composer, Me and Patterns. */
export const people = $state<{ list: Person[] }>({ list: [] });

/** Reads the active profile's people; an unavailable store leaves the list empty. */
export async function loadPeople(): Promise<void> {
  try {
    people.list = await listPeople(await getDb(), activeId());
  } catch {
    people.list = [];
  }
}

/** Adds a person; null for an empty name. Throws when the save fails. */
export async function addPerson(name: string, circle: Circle, role: string): Promise<Person | null> {
  const person = newPerson(activeId(), name, circle, role);
  if (!person) return null;
  await savePerson(await getDb(), person);
  await loadPeople();
  return person;
}

/** Renames a person; an empty name changes nothing. Throws when the save fails. */
export async function renamePerson(person: Person, name: string): Promise<void> {
  const next = newPerson(person.profileId, name, person.circle, person.role, person.id);
  if (!next) return;
  await savePerson(await getDb(), next);
  await loadPeople();
}

/** Removes a person; their records stay and read "a deleted person". */
export async function removePerson(id: string): Promise<void> {
  await deletePerson(await getDb(), id);
  await loadPeople();
}

/** A person's name, or null when the id is no longer defined. */
export const personName = (id: string | undefined): string | null => (id ? (people.list.find((p) => p.id === id)?.name ?? null) : null);
