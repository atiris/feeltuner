import type { Mood } from '../domain/entry';
import type { Side } from './dock-math';

const OPENED_KEY = 'feeltuner.dropOpened';

const openedBefore = (): boolean => {
  try {
    return sessionStorage.getItem(OPENED_KEY) === '1';
  } catch {
    return false;
  }
};

/** State of the drop as navigation; the active profile decides hand, face and mood (see profile-state). */
export const dock = $state<{
  side: Side;
  open: boolean;
  /** Kid mode of the active profile: the drop gets a face. */
  kids: boolean;
  mood: Mood | null;
  /** The drop was opened in this browser session; until then it pulses gently. */
  opened: boolean;
}>({ side: 'right', open: false, kids: false, mood: null, opened: openedBefore() });

export function markOpened(): void {
  if (dock.opened) return;
  dock.opened = true;
  try {
    sessionStorage.setItem(OPENED_KEY, '1');
  } catch {
    // Not stored: the pulse comes back on the next load.
  }
}
