import type { MessageKey } from './i18n.svelte';

/** The toggle beads left of Misty and right of him (`Dock`, `#/design`): search, journal | help, then games. */
export const TOGGLE_BEADS = [
  { id: 'search', key: 'composer.search.label', icon: 'M10.5 10.5m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5' },
  { id: 'journal', key: 'nav.journal', icon: 'M7 3.5h10.5a1.5 1.5 0 0 1 1.5 1.5v14a1.5 1.5 0 0 1-1.5 1.5H7a2 2 0 0 1-2-2v-13a2 2 0 0 1 2-2zM9 3.5v17M12 8h4' },
  { id: 'help', key: 'nav.help', icon: 'M12 6.5C10.5 5 8 4.5 4.5 4.5v13c3.5 0 6 .5 7.5 2 1.5-1.5 4-2 7.5-2v-13C16 4.5 13.5 5 12 6.5zM12 6.5v13' },
] as const satisfies readonly { id: string; key: MessageKey; icon: string }[];

/** The games bead right of help: dice. */
export const GAMES_BEAD = {
  key: 'games.label',
  icon: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM8.5 8.5h.01M15.5 15.5h.01M12 12h.01M15.5 8.5h.01M8.5 15.5h.01',
} as const satisfies { key: MessageKey; icon: string };
