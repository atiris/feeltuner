import { getDb, getSetting, setSetting } from '../data/db';

/** Whether the welcome overlay is showing; it opens once on a fresh device and from settings. */
export const firstRun = $state<{ open: boolean }>({ open: false });

/** Opens the welcome when it was never finished or skipped on this device. */
export async function initFirstRun(): Promise<void> {
  try {
    firstRun.open = !(await getSetting<boolean>(await getDb(), 'firstRunDone'));
  } catch {
    firstRun.open = false;
  }
}

export const openFirstRun = (): void => {
  firstRun.open = true;
};

export function closeFirstRun(): void {
  firstRun.open = false;
  void (async () => {
    try {
      await setSetting(await getDb(), 'firstRunDone', true);
    } catch {
      // Not stored: the welcome may show again.
    }
  })();
}
