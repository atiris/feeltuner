import { getDb } from '../data/db';
import { saveRecord, setEntryDeleted } from '../data/entries';
import { bodyEntryData, type BodyLog } from '../domain/composer';
import { dayRecord, type DayRating } from '../domain/day';
import type { Entry } from '../domain/entry';
import { dock } from './dock-state.svelte';
import { t } from './i18n.svelte';
import { activeId } from './session.svelte';
import { showToast } from './toast-state.svelte';

/**
 * Saves a body record: no feeling, so the drop's mood and the rewards stay as they
 * are. Body records are private. Throws when the save fails.
 */
export async function logBody(log: BodyLog): Promise<Entry> {
  const entry: Entry = {
    id: crypto.randomUUID(),
    profileId: activeId(),
    kind: 'body',
    time: Date.now(),
    feelings: [],
    tag: '',
    note: '',
    shareLevel: 'private',
    ...bodyEntryData(log),
  };
  const db = await getDb();
  await saveRecord(db, entry);
  showToast({
    message: t('log.body'),
    undo: {
      label: t('toast.undo'),
      run: async () => {
        dock.mood = await setEntryDeleted(db, entry.id, true);
      },
    },
  });
  return entry;
}

/**
 * Saves the day record of a date; saving the same date again replaces it, so there is
 * no undo (it would take the earlier rating with it). Throws when the save fails.
 */
export async function logDay(day: string, ratings: readonly DayRating[]): Promise<Entry> {
  const entry = dayRecord(activeId(), day, ratings, Date.now());
  await saveRecord(await getDb(), entry);
  showToast({ message: t('log.day'), undo: null });
  return entry;
}
