import { getDb } from '../data/db';
import { setEntryDeleted } from '../data/entries';
import { moodOf, type Entry, type Feeling } from '../domain/entry';
import { dock } from './dock-state.svelte';
import { t } from './i18n.svelte';
import { conceptLabel } from './concept-label';
import { saveRewarded } from './reward-state.svelte';
import { activeId, defaultShare } from './session.svelte';
import { pourIntoDrop } from './stage.svelte';
import { showToast } from './toast-state.svelte';

export interface Logged {
  entry: Entry;
  /** The mood hue of the entry, for the optional body step. */
  hue: number;
  /** Deletes the entry again, as the toast's undo does. */
  undo: () => Promise<void>;
}

export interface UndoHooks {
  /** Runs before the entry is deleted: drop any step that would still write to it. */
  undoing?: (entry: Entry) => void;
  /** Runs once the entry is gone. */
  undone?: () => void;
  /** The caller shows its own saved line and undo: no toast. */
  noToast?: boolean;
}

/** What the composer adds to the entry: whom, where, the body marks and a note. */
export type Context = Partial<Pick<Entry, 'areas' | 'place' | 'body' | 'note'>>;

/**
 * The shared log of the composer, the quick log and the drops on home: saves the
 * feelings (at least one) and body states with the reward, tints the dock drop, pours
 * the first feeling's color from `from` into it and offers an undo. Throws when the
 * save fails.
 */
export async function logEntry(
  feelings: Feeling[],
  bodyStates: string[],
  from: Element,
  hooks: UndoHooks = {},
  context: Context = {},
): Promise<Logged> {
  const at = from.getBoundingClientRect();
  const entry: Entry = {
    id: crypto.randomUUID(),
    profileId: activeId(),
    kind: 'mind',
    time: Date.now(),
    feelings,
    bodyStates,
    body: [],
    tag: '',
    note: '',
    shareLevel: defaultShare(),
    ...context,
  };
  const mood = moodOf(entry.feelings)!;
  const db = await getDb();
  await saveRewarded(db, entry, mood);
  dock.mood = mood;
  pourIntoDrop(at, feelings[0]!.conceptId);
  const undo = async (): Promise<void> => {
    hooks.undoing?.(entry);
    dock.mood = await setEntryDeleted(db, entry.id, true);
    hooks.undone?.();
  };
  if (!hooks.noToast) {
    showToast({
      message: `${t('log.logged')}: ${feelings.map((f) => conceptLabel(f.conceptId)).join(', ')}`,
      undo: { label: t('toast.undo'), run: undo },
    });
  }
  return { entry, hue: mood.hue, undo };
}

/** One tap's log: a single feeling. */
export const logFeeling = (conceptId: string, intensity: number, from: Element, hooks: UndoHooks = {}): Promise<Logged> =>
  logEntry([{ conceptId, intensity }], [], from, hooks);
