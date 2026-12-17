import { articleCode, helpTopic, journalTab, parseHash, routeHref, settingsSection, type JournalTab, type Route, type SettingsSection } from './routes';

const state = $state<{ route: Route; topic: string; article: string; tab: JournalTab; section: SettingsSection | null; visit: number }>({
  route: parseHash(location.hash),
  topic: helpTopic(location.hash),
  article: articleCode(location.hash),
  tab: journalTab(location.hash),
  section: settingsSection(location.hash),
  visit: 0,
});

window.addEventListener('hashchange', () => {
  const route = parseHash(location.hash);
  // A new view starts at its top, not at the previous view's scroll depth.
  if (route !== state.route) scrollTo(0, 0);
  state.route = route;
  state.topic = helpTopic(location.hash);
  state.article = articleCode(location.hash);
  state.tab = journalTab(location.hash);
  state.section = settingsSection(location.hash);
});

/** True once a hash change happened in this page load, so there is a page to step back to. */
let moved = false;
window.addEventListener('hashchange', () => (moved = true));

/** Leaves a page that was opened on top of another one: back where it came from, home after a direct load. */
export function leavePage(): void {
  if (moved) history.back();
  else location.replace(routeHref(''));
}

export const currentRoute =(): Route => state.route;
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
/** The article code named after `#/articles/`, or an empty string. */
export const currentArticle = (): string => state.article;
/** The journal tab named after `#/journal/`. */
export const currentJournalTab = (): JournalTab => state.tab;
/** The settings section named after `#/settings/`, or null. */
export const currentSettingsSection = (): SettingsSection | null => state.section;
