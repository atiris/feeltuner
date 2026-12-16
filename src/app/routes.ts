export const ROUTES = ['', 'tune', 'log', 'body', 'journal', 'me', 'sandbox', 'settings', 'help', 'lab', 'intimate', 'people', 'collection'] as const;
export type Route = (typeof ROUTES)[number];

/** Maps a location hash to a known route; anything else is home. */
export function parseHash(hash: string): Route {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? '';
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : '';
}

export const routeHref = (r: Route): string => `#/${r}`;

/** The second segment of a help location (`#/help/city`), else an empty string. */
export const helpTopic = (hash: string): string => {
  const [route, topic] = hash.replace(/^#\/?/, '').split(/[/?]/);
  return route === 'help' ? (topic ?? '') : '';
};

export const JOURNAL_TABS = ['entries', 'stats', 'city'] as const;
export type JournalTab = (typeof JOURNAL_TABS)[number];

/** The journal tab named after `#/journal/` (`stats`, `city`), else the entries. */
export const journalTab = (hash: string): JournalTab => {
  const [route, tab] = hash.replace(/^#\/?/, '').split(/[/?]/);
  return route === 'journal' && (tab === 'stats' || tab === 'city') ? tab : 'entries';
};

export const journalHref = (tab: JournalTab): string => (tab === 'entries' ? '#/journal' : `#/journal/${tab}`);

export const helpHref = (topic: string): string => `#/help/${topic}`;

const SHORTCUTS: Readonly<Record<string, Route>> = { j: 'journal', m: 'me' };

/** The letter that opens a route, uppercase, or undefined. */
export const shortcutKey = (route: Route): string | undefined =>
  Object.entries(SHORTCUTS).find(([, r]) => r === route)?.[0].toUpperCase();

/** The route a plain letter key opens (J journal, M me; N opens the composer in App); never with a modifier. */
export function shortcutRoute(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): Route | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  return SHORTCUTS[e.key.toLowerCase()] ?? null;
}
