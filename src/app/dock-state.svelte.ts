import type { Mood } from '../domain/entry';
import type { Insets } from './dock-math';
import type { Route } from './routes';

/** The screen's safe-area insets in CSS px, as the theme's `--safe-*` variables resolve them. */
export function readSafeInsets(): Insets {
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding:var(--safe-top) var(--safe-right) var(--safe-bottom) var(--safe-left)';
  document.body.append(probe);
  const s = getComputedStyle(probe);
  const insets = {
    top: parseFloat(s.paddingTop) || 0,
    right: parseFloat(s.paddingRight) || 0,
    bottom: parseFloat(s.paddingBottom) || 0,
    left: parseFloat(s.paddingLeft) || 0,
  };
  probe.remove();
  return insets;
}

const OPENED_KEY = 'feeltuner.dropOpened';

const openedBefore = (): boolean => {
  try {
    return sessionStorage.getItem(OPENED_KEY) === '1';
  } catch {
    return false;
  }
};

/** State of the drop as navigation; the active profile decides face and mood (see profile-state). */
export const dock = $state<{
  open: boolean;
  /** The bead menu built up above Misty's row: his record kinds, or the games of the games bead. */
  quick: 'kinds' | 'games' | null;
  /** The top edge of what is open over Misty's row (the bead menu, the finder sheet) in viewport px; home ends its area above it. */
  belowTop: number | null;
  /** The route a footer toggle (search, journal, help) was switched on from; its second tap goes back there. */
  returnTo: Route | null;
  /** Kid mode of the active profile: the drop gets a face. */
  kids: boolean;
  mood: Mood | null;
  /** The drop was opened in this browser session; until then it pulses gently. */
  opened: boolean;
}>({ open: false, quick: null, belowTop: null, returnTo: null, kids: false, mood: null, opened: openedBefore() });

export function markOpened(): void {
  if (dock.opened) return;
  dock.opened = true;
  try {
    sessionStorage.setItem(OPENED_KEY, '1');
  } catch {
    // Not stored: the pulse comes back on the next load.
  }
}
