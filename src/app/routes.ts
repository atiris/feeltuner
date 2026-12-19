export const ROUTES = ['', 'journal', 'me', 'sandbox', 'settings', 'help', 'lab', 'people', 'collection', 'park', 'compass', 'profiles', 'new', 'design', 'body', 'articles', 'talk', 'cycle'] as const;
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

/** The record type named after `#/new/` (`body`), else an empty string; the composer lives on `#/new`. */
export const newKind = (hash: string): string => {
  const [route, kind] = hash.replace(/^#\/?/, '').split(/[/?]/);
  return route === 'new' ? (kind ?? '') : '';
};

export const newHref = (kind = ''): string => (kind ? `#/new/${kind}` : '#/new');

export const JOURNAL_TABS = ['entries', 'stats', 'city'] as const;
export type JournalTab = (typeof JOURNAL_TABS)[number];

/** The journal tab named after `#/journal/` (`stats`, `city`), else the entries. */
export const journalTab = (hash: string): JournalTab => {
  const [route, tab] = hash.replace(/^#\/?/, '').split(/[/?]/);
  return route === 'journal' && (tab === 'stats' || tab === 'city') ? tab : 'entries';
};

export const journalHref = (tab: JournalTab): string => (tab === 'entries' ? '#/journal' : `#/journal/${tab}`);

/** `#/park/due` lists only the thoughts whose time to come back has come. */
export const parkDue = (hash: string): boolean => {
  const [route, part] = hash.replace(/^#\/?/, '').split(/[/?]/);
  return route === 'park' && part === 'due';
};

export const parkHref = (due = false): string => (due ? '#/park/due' : '#/park');

/** The article code named after `#/articles/`, or an empty string (the library). */
export const articleCode = (hash: string): string => {
  const [route, code] = hash.replace(/^#\/?/, '').split(/[/?]/);
  return route === 'articles' ? (code ?? '') : '';
};

export const articleHref = (code = ''): string => (code ? `#/articles/${code}` : '#/articles');

export const helpHref =(topic: string): string => `#/help/${topic}`;

/** The sections of `#/settings` the menu opens directly. */
export const SETTINGS_SECTIONS = ['look', 'language', 'reminders', 'sound', 'privacy', 'data', 'ai', 'install', 'about'] as const;
export type SettingsSection = (typeof SETTINGS_SECTIONS)[number];

/** The settings section named after `#/settings/`, else null (the page's top). */
export const settingsSection = (hash: string): SettingsSection | null => {
  const [route, section] = hash.replace(/^#\/?/, '').split(/[/?]/);
  return route === 'settings' && (SETTINGS_SECTIONS as readonly string[]).includes(section ?? '')
    ? (section as SettingsSection)
    : null;
};

export const settingsHref = (section: SettingsSection): string => `#/settings/${section}`;

const SHORTCUTS: Readonly<Record<string, Route>> = { j: 'journal', m: 'me' };

/** The letter that opens a route, uppercase, or undefined. */
export const shortcutKey = (route: Route): string | undefined =>
  Object.entries(SHORTCUTS).find(([, r]) => r === route)?.[0].toUpperCase();

/** The route a plain letter key opens (J journal, M me; N opens the composer in App); never with a modifier. */
export function shortcutRoute(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): Route | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  return SHORTCUTS[e.key.toLowerCase()] ?? null;
}
