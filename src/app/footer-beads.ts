import { ICON } from './icons';
import type { MessageKey } from './i18n.svelte';

/** The toggle beads left of Misty and right of him (`Dock`, `#/design`): search, journal (a quill) | help (the study: an open book), then games. */
export const TOGGLE_BEADS = [
  { id: 'search', key: 'composer.search.label', icon: ICON.search },
  { id: 'journal', key: 'nav.journal', icon: ICON.journal },
  { id: 'help', key: 'nav.help', icon: ICON.help },
] as const satisfies readonly { id: string; key: MessageKey; icon: string }[];

/** The games bead right of help: dice. */
export const GAMES_BEAD = {
  key: 'games.label',
  icon: ICON.games,
} as const satisfies { key: MessageKey; icon: string };
