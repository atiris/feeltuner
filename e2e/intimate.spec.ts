import { expect, gotoMe, gotoSettings, logFeeling, test, type Page } from './fixtures';

async function pin(page: Page, digits: string): Promise<void> {
  for (const d of digits) await page.getByTestId('pin-pad').getByRole('button', { name: d, exact: true }).click();
}

test('the profile lock guards the intimate diary, encrypted at rest and absent from the journal', async ({ page }) => {
  await page.clock.install();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoMe(page);
  await expect(page.getByTestId('intimate-plain')).toBeVisible();
  await page.locator('[data-profile="default"]').getByRole('button', { name: 'Set a PIN' }).click();
  await pin(page, '2468');
  await pin(page, '2468');
  await expect(page.getByTestId('intimate-plain')).toHaveCount(0);
  await page.getByTestId('lock-minutes').getByRole('button', { name: '1 min' }).click();
  await gotoSettings(page);
  await page.getByTestId('open-intimate').click();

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
          const req = open.result.transaction('private').objectStore('private').getAll();
          req.onsuccess = () => resolve(JSON.stringify(req.result));
        };
      }),
  );
  expect(stored).not.toContain('quiet evening');

  expect(stored).toContain('"sealed"');

  // A minute without input locks the profile: only the PIN pad shows.
  await page.clock.fastForward('01:10');
  await expect(page.getByTestId('pin-pad')).toContainText('Locked. Enter your PIN');
  await expect(page.getByText('quiet evening notes')).toHaveCount(0);
  await pin(page, '2468');
  await expect(page.getByText('quiet evening notes')).toBeVisible();

  // A reload starts locked; the journal never shows the diary.
  await page.goto('/#/journal');
  await page.reload();
  await expect(page.getByTestId('pin-pad')).toBeVisible();
  await pin(page, '2468');
  await expect(page.getByTestId('pin-pad')).toHaveCount(0);
  await expect(page.getByText('quiet evening notes')).toHaveCount(0);
});

test('share level and needs are chosen in the save sheet', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoSettings(page);
  await page.getByTestId('share-settings').locator('[data-level="feeling"]').click();
  await page.getByTestId('share-settings').locator('[data-need="words"]').click();
  await logFeeling(page, 'calm');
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
