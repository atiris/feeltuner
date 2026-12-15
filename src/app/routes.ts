export const ROUTES = ['', 'tune', 'journal', 'city', 'sandbox', 'settings', 'help'] as const;
export type Route = (typeof ROUTES)[number];

/** Maps a location hash to a known route; anything else is home. */
export function parseHash(hash: string): Route {
  const name = hash.replace(/^#\/?/, '').split(/[/?]/)[0] ?? '';
  return (ROUTES as readonly string[]).includes(name) ? (name as Route) : '';
}

export const routeHref = (r: Route): string => `#/${r}`;
