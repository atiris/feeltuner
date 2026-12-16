import { helpTopic, parseHash, routeHref, type Route } from './routes';

const state = $state<{ route: Route; topic: string; visit: number }>({
  route: parseHash(location.hash),
  topic: helpTopic(location.hash),
  visit: 0,
});

window.addEventListener('hashchange', () => {
  const route = parseHash(location.hash);
  // A new view starts at its top, not at the previous view's scroll depth.
  if (route !== state.route) scrollTo(0, 0);
  state.route = route;
  state.topic = helpTopic(location.hash);
});

export const currentRoute = (): Route => state.route;
/** Counts openings of the view already shown; the view is rebuilt on each. */
export const currentVisit = (): number => state.visit;

/** Opens a route from the menu or a shortcut; asking for the open view starts it afresh. */
export function openRoute(route: Route): void {
  if (route === state.route && location.hash === routeHref(route)) {
    scrollTo(0, 0);
    state.visit += 1;
  } else location.hash = routeHref(route);
}
/** The help topic named after `#/help/`, or an empty string. */
export const currentTopic = (): string => state.topic;
