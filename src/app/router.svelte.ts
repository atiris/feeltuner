import { helpTopic, parseHash, type Route } from './routes';

const state = $state<{ route: Route; topic: string }>({
  route: parseHash(location.hash),
  topic: helpTopic(location.hash),
});

window.addEventListener('hashchange', () => {
  state.route = parseHash(location.hash);
  state.topic = helpTopic(location.hash);
});

export const currentRoute = (): Route => state.route;
/** The help topic named after `#/help/`, or an empty string. */
export const currentTopic = (): string => state.topic;
