import { helpTopic, parseHash, type Route } from './routes';

const state = $state<{ route: Route; topic: string }>({
  route: parseHash(location.hash),
  topic: helpTopic(location.hash),
});

window.addEventListener('hashchange', () => {
  const route = parseHash(location.hash);
  // A new view starts at its top, not at the previous view's scroll depth.
  if (route !== state.route) scrollTo(0, 0);
  state.route = route;
  state.topic = helpTopic(location.hash);
});

export const currentRoute = (): Route => state.route;
/** The help topic named after `#/help/`, or an empty string. */
export const currentTopic = (): string => state.topic;
