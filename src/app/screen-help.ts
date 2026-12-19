import type { HelpTopic } from '../domain/help';
import type { JournalTab, Route } from './routes';

/**
 * The header's help bead: a short help for the screen in view (`screenhelp.<screen>` in the
 * locales). Key screens have their own; every other screen gets the general one, on how to
 * use the app. `topic` is the study page that tells more, if there is one.
 */
export const HELP_SCREENS = ['home', 'new', 'journal', 'stats', 'city', 'me', 'people', 'settings', 'study', 'general'] as const;
export type HelpScreen = (typeof HELP_SCREENS)[number];

const OWN: Partial<Record<Route, HelpScreen>> = {
  '': 'home',
  new: 'new',
  me: 'me',
  people: 'people',
  settings: 'settings',
  help: 'study',
};

const TOPIC: Partial<Record<HelpScreen | Route, HelpTopic>> = {
  home: 'how',
  new: 'questions',
  journal: 'what_now',
  stats: 'system',
  city: 'city',
  me: 'profiles',
  people: 'sharing',
  settings: 'data',
  general: 'how',
  sandbox: 'mixed',
  body: 'body',
  profiles: 'profiles',
};

export function screenHelp(route: Route, tab: JournalTab): { screen: HelpScreen; topic: HelpTopic | null } {
  const screen: HelpScreen = route === 'journal' ? (tab === 'entries' ? 'journal' : tab) : (OWN[route] ?? 'general');
  return { screen, topic: (screen === 'general' ? TOPIC[route] : undefined) ?? TOPIC[screen] ?? null };
}
