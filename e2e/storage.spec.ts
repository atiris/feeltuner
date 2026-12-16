import { expect, gotoMe, gotoSettings, logFeeling, test, type Page } from './fixtures';

test('the backup goes to own storage, and a wiped phone restores it on first run', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await logFeeling(page, 'calm');
  await expect(page.getByRole('status')).toContainText('Logged: Calm');

  await gotoSettings(page);
  await page.getByTestId('storage-connect-dropbox').click();
  await page.getByRole('switch', { name: 'Back up to my storage' }).click();
  await page.getByTestId('storage-password').fill('short');
  await expect(page.getByTestId('storage-submit')).toBeDisabled();
  await page.getByTestId('storage-password').fill('misty-pond-42');
  await page.getByTestId('storage-submit').click();
  await expect(page.getByTestId('storage-last')).toContainText('Last backup:');

  // A wipe clears localStorage, the fake cloud too: the test keeps the cloud, as a real account does.
  const key = 'feeltuner.fakeStorage.dropbox';
  const cloud = await page.evaluate((k) => localStorage.getItem(k)!, key);
  expect(JSON.parse(cloud).files['feeltuner-backup']).toBeTruthy();
  await page.getByTestId('wipe').click();
  await page.removeLocatorHandler(page.getByTestId('firstrun-skip'));
  await page.getByTestId('wipe-confirm').click();
  await page.waitForURL(/#\/?$/);
  await page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, cloud]);
  await page.reload();

  // Still connected and no backup on this device: the welcome opens the restore at once.
  const form = page.getByTestId('storage-form-restore');
  await expect(form).toBeVisible();
  await page.getByTestId('storage-password').fill('wrong-password');
  await page.getByTestId('storage-submit').click();
  await expect(page.getByTestId('storage-message')).toContainText('does not open the backup');
  await page.getByTestId('storage-password').fill('misty-pond-42');
  await page.getByTestId('storage-submit').click();
  await expect(page.getByTestId('firstrun-skip')).toHaveCount(0);

  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
  // The restored device goes on backing up with the same password.
  await gotoSettings(page);
  await expect(page.getByTestId('storage-last')).toBeVisible();
});

/** Saves the code on screen as a file and returns its path. */
async function saveCode(page: Page): Promise<string> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('people-save').click()]);
  return download.path();
}

async function addPeer(page: Page, file: string, name: string): Promise<void> {
  await page.getByTestId('people-file').setInputFiles(file);
  await page.getByTestId('people-confirm').getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

test('pairings survive a wipe and a restore: a state the partner sealed before still opens', async ({ page: a, browser }, info) => {
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: a.viewportSize() });
  const b = await context.newPage();
  await b.addLocatorHandler(b.getByTestId('firstrun-skip'), (skip) => skip.click());
  for (const p of [a, b]) {
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.goto('/#/people');
  }
  await a.getByTestId('people-mine').click();
  await addPeer(b, await saveCode(a), 'Alex');
  await b.getByTestId('people-mine').click();
  await addPeer(a, await saveCode(b), 'Bea');
  await b.getByTestId('people-send').click();
  const state = await saveCode(b);

  await gotoSettings(a);
  await a.getByTestId('storage-connect-dropbox').click();
  await a.getByRole('switch', { name: 'Back up to my storage' }).click();
  await a.getByTestId('storage-password').fill('misty-pond-42');
  await a.getByTestId('storage-submit').click();
  await expect(a.getByTestId('storage-last')).toContainText('Last backup:');

  const key = 'feeltuner.fakeStorage.dropbox';
  const cloud = await a.evaluate((k) => localStorage.getItem(k)!, key);
  await a.getByTestId('wipe').click();
  await a.removeLocatorHandler(a.getByTestId('firstrun-skip'));
  await a.getByTestId('wipe-confirm').click();
  await a.waitForURL(/#\/?$/);
  await a.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, cloud]);
  await a.reload();
  await a.getByTestId('storage-password').fill('misty-pond-42');
  await a.getByTestId('storage-submit').click();
  await expect(a.getByTestId('firstrun-skip')).toHaveCount(0);

  await a.goto('/#/people');
  await expect(a.getByRole('heading', { name: 'Bea' })).toBeVisible();
  await expect(a.locator('[data-pair-again]')).toHaveCount(0);
  await a.getByTestId('people-file').setInputFiles(state);
  await expect(a.getByTestId('people-status')).toHaveText('New state from Bea.');
  await context.close();
});

// The e2e build sets VITE_STORAGE_FAKE=1: every provider is the in-memory fake.
test('the owner connects own storage, sees the account and disconnects', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoSettings(page);
  const section = page.getByTestId('storage-settings');
  await expect(section).toContainText('encrypted on this device with your password');
  await expect(section).toContainText('Google asks you to confirm the connection again after about an hour');
  await expect(page.getByTestId('storage-connect-google')).toBeVisible();
  await expect(page.getByTestId('storage-connect-dropbox')).toBeVisible();
  await expect(page.getByTestId('storage-connect-onedrive')).toBeVisible();

  await page.getByTestId('storage-connect-dropbox').click();
  await expect(page.getByTestId('storage-account')).toContainText('misty@example.test');
  await expect(page.getByTestId('storage-tap')).toHaveCount(0);

  // A reload keeps the connection; an expired one shows one quiet line, never a modal.
  await page.evaluate(() => {
    const key = 'feeltuner.fakeStorage.dropbox';
    localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)!), expired: true }));
  });
  await gotoSettings(page);
  await expect(page.getByTestId('storage-tap')).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByTestId('storage-tap').getByRole('button').click();
  await expect(page.getByTestId('storage-tap')).toHaveCount(0);

  await page.getByTestId('storage-disconnect').click();
  await expect(page.getByTestId('storage-connect-google')).toBeVisible();
  await expect(page.getByTestId('storage-account')).toHaveCount(0);
});

test('a child profile has no storage section', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoMe(page);
  await page.getByTestId('profiles').getByLabel('Name').fill('Mia');
  await page.getByRole('button', { name: 'Add child' }).click();
  await page.getByRole('button', { name: 'Switch profile' }).click();
  await page.locator('[data-testid="profile-switcher"] [data-profile]:not([data-profile="default"])').click();
  await gotoSettings(page);
  await expect(page.getByTestId('storage-settings')).toHaveCount(0);
});
