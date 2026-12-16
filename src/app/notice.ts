import notice from '../content/notice.json';

/** What both the page and the service worker need to show a notification. */
export interface Shower {
  scope: string;
  showNotification(title: string, options: object): Promise<void>;
}

/** The Periodic Background Sync tag that wakes the service worker for the reminder. */
export const REMINDER_SYNC = 'feeltuner-reminder';

/** The few texts a notification needs (also used by the service worker), kept apart from the language files. */
const catalogs: Record<'en' | 'sk', Record<string, string>> = notice;

/** The texts of a profile's chosen language, else of the browser's. */
export function noticeTexts(language: string | undefined): Record<string, string> {
  if (language === 'sk' || language === 'en') return catalogs[language];
  return catalogs[(navigator.language ?? 'en').toLowerCase().startsWith('sk') ? 'sk' : 'en'];
}

/** The gentle reminder: one quiet invitation, no name on it (a shared device shows it to anyone). */
export function showReminder(reg: Shower, language: string | undefined): Promise<void> {
  const texts = noticeTexts(language);
  return reg.showNotification(texts['reminder.notice.title'] ?? 'FeelTuner', {
    body: texts['reminder.notice.body'] ?? '',
    icon: new URL('icons/icon-192.png', reg.scope).href,
    tag: 'feeltuner-reminder',
    data: { route: '' },
  });
}
