import type { MessageKey } from './i18n.svelte';

/** The toggle beads left of Misty and right of him (`Dock`, `#/design`): search, journal (a strapped diary) | help (the study: a graduation cap), then games. */
export const TOGGLE_BEADS = [
  { id: 'search', key: 'composer.search.label', icon: 'M10.5 10.5m-6 0a6 6 0 1 0 12 0a6 6 0 1 0-12 0M15 15l5 5' },
  { id: 'journal', key: 'nav.journal', icon: 'M6.5 3H17a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6.5A1.5 1.5 0 0 1 5 19.5v-15A1.5 1.5 0 0 1 6.5 3zM8.5 3v18M12 3v6l1.5-1.25L15 9V3M16 11h4.5v3H16z' },
  { id: 'help', key: 'nav.help', icon: 'M12 4.5 2.5 9l9.5 4.5L21.5 9zM6.5 11v4.5c0 1.5 2.5 3 5.5 3s5.5-1.5 5.5-3V11M21.5 9v5' },
] as const satisfies readonly { id: string; key: MessageKey; icon: string }[];

/** The games bead right of help: dice. */
export const GAMES_BEAD = {
  key: 'games.label',
  icon: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM8.5 8.5h.01M15.5 15.5h.01M12 12h.01M15.5 8.5h.01M8.5 15.5h.01',
} as const satisfies { key: MessageKey; icon: string };
