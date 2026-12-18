import { expect, test as base, type Locator, type Page } from '@playwright/test';

export { expect, type Page } from '@playwright/test';

/**
 * Writes fictional entries of the default profile straight into the database, sealed with its
 * device key the way the app does (`src/data/vault.ts`); the page must have loaded the app once.
 */
export interface SeedEntry {
  id: string;
  profileId: string;
  time: number;
  [key: string]: unknown;
}

export async function seedEntries(page: Page, entries: SeedEntry[]): Promise<void> {
  await page.evaluate(async (list) => {
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const req = indexedDB.open('feeltuner');
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
    const done = (tx: IDBTransaction): Promise<void> => new Promise((ok) => (tx.oncomplete = () => ok()));
    const profileId = 'default';
    const read = await new Promise<{ device?: CryptoKey } | undefined>((ok) => {
      const get = db.transaction('keys').objectStore('keys').get(profileId);
      get.onsuccess = () => ok(get.result);
    });
    const device = read?.device ?? (await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']));
    const sealed = await Promise.all(
      list.map(async (e) => {
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const data = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, device, new TextEncoder().encode(JSON.stringify(e))));
        return { id: e.id, profileId: e.profileId, time: e.time, box: { iv, data } };
      }),
    );
    const tx = db.transaction(['keys', 'entries'], 'readwrite');
    if (!read?.device) tx.objectStore('keys').put({ ...read, profileId, device });
    for (const s of sealed) tx.objectStore('entries').put(s);
    await done(tx);
    db.close();
  }, entries);
}

/** Opens the settings with every collapsed section expanded. */
export async function gotoSettings(page: Page): Promise<void> {
  await page.goto('/#/settings');
  await openFolds(page);
}

/** Expands every collapsed settings section on the page. */
export async function openFolds(page: Page): Promise<void> {
  await page.getByTestId('look-settings').waitFor();
  await page.locator('details.fold').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
}

/** Confirms the open wipe and waits for the reload it ends with (the hash changes first). */
export async function confirmWipe(page: Page): Promise<void> {
  await Promise.all([page.waitForEvent('load'), page.getByTestId('wipe-confirm').click()]);
}

/** Opens the profile page with every row expanded. */
export async function gotoMe(page: Page): Promise<void> {
  await page.goto('/#/me');
  await openMe(page);
}

/** Expands every collapsed card of the profile page. */
export async function openMe(page: Page): Promise<void> {
  await page.getByTestId('me-identity').waitFor();
  await page.locator('details.fold').evaluateAll((all) => all.forEach((d) => ((d as HTMLDetailsElement).open = true)));
}

/** Adds a child profile from the chooser, then switches back to the owner (no PIN). */
export async function addChild(page: Page, name: string): Promise<void> {
  await page.goto('/#/profiles');
  await page.getByTestId('chooser-add').click();
  const add = page.getByTestId('add-person');
  await add.getByRole('button', { name: /^Child/ }).click();
  await add.getByTestId('firstrun-name').fill(name);
  await add.getByTestId('firstrun-name-confirm').click();
  await page.waitForURL(/#\/$/);
  await switchTo(page, true);
}

/** Switches from the chooser page to the owner, or to the first other profile; no PIN. */
export async function switchTo(page: Page, owner: boolean): Promise<void> {
  await page.goto('/#/profiles');
  await page.getByTestId('profile-chooser').locator(owner ? '[data-profile="default"]' : '[data-profile]:not([data-profile="default"])').click();
  await page.waitForURL(/#\/$/);
}

/** Rates one area of the open day record: opens it when closed, then Home and arrows on its slider. */
export async function rateDay(record: Locator, area: string, value: number): Promise<void> {
  const row = record.locator(`[data-area="${area}"]`);
  const open = row.locator('[data-role="day-open"]');
  if (await open.count()) await open.click();
  const slider = row.getByRole('slider');
  await slider.focus();
  await slider.press('Home');
  for (let i = 0; i < value; i++) await slider.press('ArrowRight');
}

/** The drops from the basic feelings down to a feeling, for the composer. */
const FEELING_PATH: Readonly<Record<string, string[]>> = {
  worry: ['concept:fear', 'concept:worry'],
  calm: ['concept:calm'],
  anger: ['concept:anger'],
  hopelessness: ['concept:sadness', 'concept:dejection', 'concept:hopelessness'],
};

/** Opens the composer from home and pours one feeling into Misty; the confirm is left to the caller. */
export async function pourFeeling(page: Page, concept: keyof typeof FEELING_PATH & string): Promise<Locator> {
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  for (const drop of FEELING_PATH[concept]!) await dialog.locator(`[data-drop="${drop}"]`).click();
  await dialog.locator('[data-role="marked"]').click();
  return dialog;
}

/** Confirms the composer and closes the share step that follows when a partner is paired. */
export async function confirmEntry(dialog: Locator): Promise<void> {
  await dialog.locator('[data-role="confirm"]').click();
  const done = dialog.getByRole('button', { name: 'Done' });
  await expect(async () => {
    if ((await dialog.count()) === 0) return;
    if (await done.isVisible()) await done.click();
    await expect(dialog).toHaveCount(0, { timeout: 1000 });
  }).toPass();
}

/** Logs one feeling through the composer and waits until it is saved. */
export async function logFeeling(page: Page, concept: keyof typeof FEELING_PATH & string): Promise<void> {
  await confirmEntry(await pourFeeling(page, concept));
}

/** Every spec but the first-run one skips the welcome overlay when it appears. */
export const test = base.extend({
  page: async ({ page }, use) => {
    // The bundled Chromium's renderer crashes on the static SpeechRecognition.available() the
    // dictation check calls, so pages start without speech recognition; a spec that needs it
    // installs its own fake.
    await page.addInitScript(() => {
      delete (window as { SpeechRecognition?: unknown }).SpeechRecognition;
      delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
    });
    await page.addLocatorHandler(page.getByTestId('firstrun-skip'), (skip) => skip.click());
    await use(page);
  },
});
