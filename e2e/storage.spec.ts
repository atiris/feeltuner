import { expect, gotoMe, gotoSettings, test } from './fixtures';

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
