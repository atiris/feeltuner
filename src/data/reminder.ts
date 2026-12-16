import { dayKey } from '../domain/journal';
import { reminderDue } from '../domain/reminder';
import { deleteSetting, getSetting, reminderKey, setSetting, type Db } from './db';
import { listRecords } from './entries';

/** A profile's gentle reminder: the local time it may come, and the day it last came. */
export interface Reminder {
  time: string;
  shown?: string;
}

export const getReminder = (db: Db, profileId: string): Promise<Reminder | undefined> => getSetting<Reminder>(db, reminderKey(profileId));

/** Turns the reminder on at `time`, or off with null. */
export async function setReminder(db: Db, profileId: string, time: string | null): Promise<void> {
  if (time === null) await deleteSetting(db, reminderKey(profileId));
  else await setSetting(db, reminderKey(profileId), { ...(await getReminder(db, profileId)), time });
}

/** Every profile's reminder on this device, with the profile's chosen language. */
export async function listReminders(db: Db): Promise<{ profileId: string; language?: string; reminder: Reminder }[]> {
  const out = [];
  for (const p of await db.getAll('profiles')) {
    const reminder = await getReminder(db, p.id);
    if (reminder) out.push({ profileId: p.id, language: p.language, reminder });
  }
  return out;
}

/**
 * The reminders due now (`reminderDue`), each marked as shown for today so the page and
 * the service worker never both show it. Returns the languages to show them in.
 */
export async function claimDue(db: Db, now: number): Promise<(string | undefined)[]> {
  const midnight = new Date(now).setHours(0, 0, 0, 0);
  const due = [];
  for (const { profileId, language, reminder } of await listReminders(db)) {
    const logged = (await listRecords(db, profileId, { from: midnight })).length > 0;
    if (!reminderDue(reminder.time, now, reminder.shown, logged)) continue;
    await setSetting(db, reminderKey(profileId), { ...reminder, shown: dayKey(now) });
    due.push(language);
  }
  return due;
}
