import { expect, gotoSettings, test } from './fixtures';

test('encrypted export, a wiped journal, import restores it; a wrong password is refused', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The share sheet is not testable: the export falls back to a download.
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));

  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('calm');
  await page.locator('.tile[data-concept="calm"]').click();
  await expect(page.getByRole('status')).toContainText('Logged: Calm');

  await gotoSettings(page);
  await expect(page.getByTestId('export-encrypted')).toBeDisabled();
  await page.getByTestId('export-password').fill('correct horse');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByTestId('export-encrypted').click(),
  ]);
  expect(download.suggestedFilename()).toMatch(/\.ftbackup$/);
  const file = await download.path();

  // Wipe the entries from the database.
  await page.evaluate(async () => {
    const name = (await indexedDB.databases()).find((d) => d.name)?.name ?? '';
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const req = indexedDB.open(name);
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
    const tx = db.transaction('entries', 'readwrite');
    tx.objectStore('entries').clear();
    await new Promise((ok) => (tx.oncomplete = ok));
    db.close();
  });
  await page.goto('/#/journal');
  await page.reload();
  await expect(page.locator('.row[data-entry]')).toHaveCount(0);

  await gotoSettings(page);
  await page.getByTestId('import-file').setInputFiles(file!);
  await page.getByTestId('import-password').fill('wrong password');
  await page.getByTestId('import-run').click();
  await expect(page.getByTestId('data-message')).toContainText('Wrong password');

  await page.getByTestId('import-password').fill('correct horse');
  await page.getByTestId('import-run').click();
  await expect(page.getByTestId('import-summary')).toContainText('Added 1');

  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
  expect(errors).toEqual([]);
});
