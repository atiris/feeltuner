import { expect, gotoMe, gotoSettings, test, type Page } from './fixtures';

async function pin(page: Page, digits: string): Promise<void> {
  for (const d of digits) await page.getByTestId('pin-pad').getByRole('button', { name: d, exact: true }).click();
}

test('intimate diary is PIN locked, encrypted at rest and absent from the journal', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoSettings(page);
  await expect(page.getByTestId('open-intimate')).toHaveCount(0);

  await gotoMe(page);
  await page.locator('[data-profile="default"]').getByRole('button', { name: 'Set a PIN' }).click();
  await pin(page, '2468');
  await pin(page, '2468');
  await gotoSettings(page);
  await page.getByTestId('open-intimate').click();

  await pin(page, '2468');
  await page.getByTestId('intimate-new').click();
  await page.locator('textarea').fill('quiet evening notes');
  await page.getByRole('button', { name: 'Save entry' }).click();
  await expect(page.locator('[data-intimate]')).toHaveCount(1);

  // At rest nothing readable is stored.
  const stored = await page.evaluate(
    () =>
      new Promise<string>((resolve) => {
        const open = indexedDB.open('feeltuner');
        open.onsuccess = () => {
          const req = open.result.transaction('intimate').objectStore('intimate').getAll();
          req.onsuccess = () => resolve(JSON.stringify(req.result));
        };
      }),
  );
  expect(stored).not.toContain('quiet evening');

  // Leaving locks it; the journal never shows it.
  await page.goto('/#/journal');
  await expect(page.getByText('quiet evening notes')).toHaveCount(0);
  await page.goto('/#/intimate');
  await expect(page.getByTestId('pin-pad')).toBeVisible();
  await pin(page, '2468');
  await expect(page.locator('[data-intimate]')).toHaveCount(1);
  await expect(page.getByText('quiet evening notes')).toBeVisible();
});

test('share level and needs are chosen in the save sheet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoSettings(page);
  await page.getByTestId('share-settings').locator('[data-level="feeling"]').click();
  await page.getByTestId('share-settings').locator('[data-need="words"]').click();
  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('calm');
  await page.locator('.tile[data-concept="calm"]').click();
  await page.goto('/#/journal');
  await page.locator('.row[data-entry]').first().click();
  await expect(page.locator('[data-level="feeling"]')).toHaveAttribute('aria-checked', 'true');
  await page.locator('[data-level="full"]').click();
  await page.getByLabel("Let's talk about this").check();
  await page.locator('[data-need="touch"]').click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await page.locator('.row[data-entry]').first().click();
  await expect(page.locator('[data-level="full"]')).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByLabel("Let's talk about this")).toBeChecked();
  await expect(page.locator('[data-need="touch"]')).toHaveAttribute('aria-pressed', 'true');
});
