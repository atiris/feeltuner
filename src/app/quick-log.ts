import { getDb } from '../data/db';
import { setEntryDeleted } from '../data/entries';
import { moodOf, type Entry } from '../domain/entry';
import { dock } from './dock-state.svelte';
import { t, type MessageKey } from './i18n.svelte';
import { conceptLabel } from './concept-label';
import { saveRewarded } from './reward-state.svelte';
import { activeId, defaultShare } from './session.svelte';
import { pourIntoDrop } from './stage.svelte';
import { showToast } from './toast-state.svelte';

export interface Logged {
  entry: Entry;
  /** The mood hue of the entry, for the optional body step. */
  hue: number;
}

export interface UndoHooks {
  /** Runs before the entry is deleted: drop any step that would still write to it. */
  undoing?: (entry: Entry) => void;
  /** Runs once the entry is gone. */
  undone?: () => void;
}

/**
 * One tap's log, shared by the quick log and the drops on home: saves a single feeling
 * with its reward, tints the dock drop, pours the color from `from` into it and offers
 * an undo. Throws when the save fails.
 */
export async function logFeeling(conceptId: string, intensity: number, from: Element, hooks: UndoHooks = {}): Promise<Logged> {
  const at = from.getBoundingClientRect();
  const entry: Entry = {
    id: crypto.randomUUID(),
    profileId: activeId(),
    time: Date.now(),
    feelings: [{ conceptId, intensity }],
    bodyStates: [],
    body: [],
    tag: '',
    note: '',
    shareLevel: defaultShare(),
  };
  const mood = moodOf(entry.feelings)!;
  const db = await getDb();
  await saveRewarded(db, entry, mood);
  dock.mood = mood;
  pourIntoDrop(at, conceptId);
  showToast({
    message: `${t('log.logged')}: ${conceptLabel(conceptId)}`,
    undo: {
      label: t('toast.undo'),
      run: async () => {
        hooks.undoing?.(entry);
        dock.mood = await setEntryDeleted(db, entry.id, true);
        hooks.undone?.();
      },
    },
  });
  return { entry, hue: mood.hue };
}
