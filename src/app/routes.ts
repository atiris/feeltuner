export const ROUTES = ['', 'tune', 'log', 'body', 'journal', 'city', 'sandbox', 'settings', 'help', 'lab', 'intimate', 'people', 'collection', 'variants'] as const;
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

export const helpHref = (topic: string): string => `#/help/${topic}`;

const SHORTCUTS: Readonly<Record<string, Route>> = { t: 'tune', q: 'log', j: 'journal', c: 'city' };

/** The letter that opens a route, uppercase, or undefined. */
export const shortcutKey = (route: Route): string | undefined =>
  Object.entries(SHORTCUTS).find(([, r]) => r === route)?.[0].toUpperCase();

/** The route a plain letter key opens (T tune, Q quick log, J journal, C city); never with a modifier. */
export function shortcutRoute(e: Pick<KeyboardEvent, 'key' | 'ctrlKey' | 'metaKey' | 'altKey'>): Route | null {
  if (e.ctrlKey || e.metaKey || e.altKey) return null;
  return SHORTCUTS[e.key.toLowerCase()] ?? null;
}
