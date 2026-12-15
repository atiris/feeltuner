import { getDb, getSetting, setSetting } from '../data/db';
import type { Side } from './dock-math';

/** The latest entry's color and valence; entries themselves arrive with plan 08. */
export interface Mood {
  hue: number;
  valence: number;
}

/** State of the drop as navigation, stored in settings where it must survive a restart. */
export const dock = $state<{
  side: Side;
  open: boolean;
  /** Kids mode: the drop gets a face (profiles arrive with plan 12). */
  kids: boolean;
  mood: Mood | null;
}>({ side: 'right', open: false, kids: false, mood: null });

/** Reads the stored hand, kids flag and latest mood before the first paint. */
export async function initDock(): Promise<void> {
  try {
    const db = await getDb();
    dock.side = (await getSetting<Side>(db, 'handedness')) ?? 'right';
    dock.kids = (await getSetting<boolean>(db, 'kids')) ?? false;
    dock.mood = (await getSetting<Mood>(db, 'latestMood')) ?? null;
  } catch {
    // Storage unavailable (private mode): the defaults stand.
  }
}

export async function saveSide(side: Side): Promise<void> {
  try {
    await setSetting(await getDb(), 'handedness', side);
  } catch {
    // Not stored: the choice holds until the page closes.
  }
}
