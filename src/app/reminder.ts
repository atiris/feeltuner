import { getDb } from '../data/db';
import { claimDue, listReminders, setReminder } from '../data/reminder';
import { msUntil } from '../domain/reminder';
import { getParkNotified, setParkNotified } from '../data/parking';
import { noticeTexts, REMINDER_SYNC, showReminder } from './notice';

/**
 * The gentle reminder (.specify/product.md): off by default, one local notification a day
 * at the chosen time, only on a day without a log. A page timer shows it while the app
 * is open in the background; an installed app also lets the browser wake the service
 * worker (Periodic Background Sync), when and if the browser decides to.
 */

interface PeriodicSync {
  register(tag: string, options: { minInterval: number }): Promise<void>;
  unregister(tag: string): Promise<void>;
}

const HOUR = 3_600_000;
let timer = 0;

export const notificationsSupported = (): boolean => 'Notification' in window && 'serviceWorker' in navigator;

/** The page's service worker registration; null in development, where none is registered. */
async function registration(): Promise<ServiceWorkerRegistration | null> {
  return (await navigator.serviceWorker.getRegistration().catch(() => undefined)) ?? null;
}

async function remindNow(): Promise<void> {
  const languages = await claimDue(await getDb(), Date.now());
  // The app in front of the person already is the invitation.
  if (!languages.length || document.visibilityState === 'visible') return;
  const reg = await registration();
  if (reg) for (const language of languages) await showReminder(reg, language);
}

/**
 * One local notification per new return time of a parked thought, only while the person's
 * reminder is on, permission is given and the page is in the background. It carries no text
 * of the thought. Called by the page timer that also shows the return bead.
 */
export async function notifyDueThoughts(profileId: string, due: readonly { returnAt?: number }[]): Promise<void> {
  const latest = Math.max(0, ...due.map((p) => p.returnAt ?? 0));
  const db = await getDb();
  if (!latest || latest <= (await getParkNotified(db, profileId))) return;
  const own = (await listReminders(db)).find((r) => r.profileId === profileId);
  if (!own || !notificationsSupported() || Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
  const reg = await registration();
  if (!reg) return;
  await setParkNotified(db, profileId, latest);
  const texts = noticeTexts(own.language);
  await reg.showNotification(texts['park.notice.title'] ?? 'FeelTuner', {
    body: texts['park.notice.body'] ?? '',
    icon: new URL('icons/icon-192.png', reg.scope).href,
    tag: 'feeltuner-park',
    data: { route: 'park/due' },
  });
}

/** Arms the page timer for the next reminder of any profile on this device. */
export async function scheduleReminders(): Promise<void> {
  clearTimeout(timer);
  if (!notificationsSupported() || Notification.permission !== 'granted') return;
  const list = await listReminders(await getDb());
  if (!list.length) return;
  const wait = Math.min(...list.map((r) => msUntil(r.reminder.time, Date.now())));
  // A second past the minute, so the clock already shows the chosen time.
  timer = window.setTimeout(() => void remindNow().finally(() => void scheduleReminders()), wait + 1000);
}

/**
 * Turns a profile's reminder on at `time` (asking for the notification permission, so it
 * needs a tap) or off with null. Returns false when the permission is not given.
 */
export async function changeReminder(profileId: string, time: string | null): Promise<boolean> {
  if (time !== null && (!notificationsSupported() || (await Notification.requestPermission()) !== 'granted')) return false;
  const db = await getDb();
  await setReminder(db, profileId, time);
  const periodic = ((await registration()) as { periodicSync?: PeriodicSync } | null)?.periodicSync;
  const any = (await listReminders(db)).length > 0;
  await (any ? periodic?.register(REMINDER_SYNC, { minInterval: HOUR }) : periodic?.unregister(REMINDER_SYNC))?.catch(() => undefined);
  await scheduleReminders();
  return true;
}
