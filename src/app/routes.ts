export const ROUTES = ['', 'tune', 'journal', 'city', 'sandbox', 'settings', 'help', 'lab'] as const;
export type Route = (typeof ROUTES)[number];

/** Routes in the main navigation; `lab` is a tuning tool reached only by its URL. */
export const NAV_ROUTES = ROUTES.filter((r) => r !== 'lab');

/** Maps a location hash to a known route; anything else is home. */
export function parseHash(hash: string): Route {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? '';
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : '';
}

export const routeHref = (r: Route): string => `#/${r}`;
