import { deleteSetting, getDb, getSetting, setSetting } from '../data/db';
import { routeHref } from './routes';

/** The account portal, outside the app; registration and payment happen there (`docs/server-api.md`). */
export const ACCOUNT_PORTAL = 'https://account.feeltuner.com';
const RESUME = 'welcomeResume';

/** The welcome's choices, kept while the person registers on the portal. */
export interface WelcomeChoices {
  name: string;
  simple: boolean;
  partner: boolean;
  anchors: boolean;
  aiOn: boolean;
}

/** What the portal's return address says: the account made under a login name, or no account. */
export type Returned = { kind: 'signin'; name: string } | { kind: 'failed' };

/** Reads the portal's return from the address: `?registered=<name>`, or `?registration=<anything>` when none was made. */
export function readReturn(search: string): Returned | null {
  const params = new URLSearchParams(search);
  const name = params.get('registered')?.trim().slice(0, 32);
  if (name) return { kind: 'signin', name };
  return params.has('registration') || params.has('registered') ? { kind: 'failed' } : null;
}

/** Whether the welcome overlay is showing; it opens once on a fresh device and from settings. */
export const firstRun = $state<{ open: boolean; returned: Returned | null; resume: WelcomeChoices | null }>({
  open: false,
  returned: null,
  resume: null,
});

/** Opens the welcome when it was never finished or skipped on this device, or when the portal sends the person back to it. */
export async function initFirstRun(): Promise<void> {
  const returned = readReturn(location.search);
  if (returned) history.replaceState(history.state, '', location.pathname + location.hash);
  try {
    const db = await getDb();
    const resume = returned ? ((await getSetting<WelcomeChoices>(db, RESUME)) ?? null) : null;
    if (resume) Object.assign(firstRun, { open: true, returned, resume });
    else {
      // A return without the welcome's choices came from "Account and security" (`#/me`), which signs in with it.
      firstRun.returned = returned;
      firstRun.open = !(await getSetting<boolean>(db, 'firstRunDone'));
    }
  } catch {
    firstRun.open = false;
  }
}

export const openFirstRun = (): void => {
  firstRun.open = true;
};

/** Leaves for the portal, which sends the person back here: with the welcome's choices to the welcome, without them to "Account and security". */
export async function leaveForRegistration(choices?: WelcomeChoices): Promise<void> {
  if (choices)
    try {
      await setSetting(await getDb(), RESUME, choices);
    } catch {
      // Not stored: the return opens the welcome from its start.
    }
  const back = location.origin + location.pathname + (choices ? '' : routeHref('me'));
  location.assign(`${ACCOUNT_PORTAL}/?return=${encodeURIComponent(back)}`);
}

export function closeFirstRun(): void {
  Object.assign(firstRun, { open: false, returned: null, resume: null });
  void (async () => {
    try {
      const db = await getDb();
      await setSetting(db, 'firstRunDone', true);
      await deleteSetting(db, RESUME);
    } catch {
      // Not stored: the welcome may show again.
    }
  })();
}
