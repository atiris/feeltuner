import { parseHash, type Route } from './routes';

const state = $state<{ route: Route }>({ route: parseHash(location.hash) });

window.addEventListener('hashchange', () => {
  state.route = parseHash(location.hash);
});

export const currentRoute = (): Route => state.route;
