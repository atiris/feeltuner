import { expect, gotoMe, openMe, test, type Page } from './fixtures';

async function pin(page: Page, digits: string): Promise<void> {
  for (const d of digits) await page.getByTestId('pin-pad').getByRole('button', { name: d, exact: true }).click();
}

test('the PIN pad of the manual: set a PIN, a wrong one shows the 13 px status, the right one clears it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoMe(page);
  const setPin = page.locator('[data-profile="default"]').getByRole('button', { name: 'Set a PIN' });
  await expect(async () => {
    await openMe(page);
    await expect(setPin).toBeVisible({ timeout: 500 });
  }).toPass();
  await setPin.click();
  // The sheet title row carries the name and the close bead; the pad has no cancel key.
  const pad = page.getByTestId('pin-pad');
  await expect(page.getByRole('dialog').getByRole('button', { name: 'Close' })).toBeVisible();
  await pin(page, '1234');
  await pin(page, '1234');
  await expect(pad).toHaveCount(0);

  await page.locator('[data-profile="default"]').getByRole('button', { name: 'Remove the PIN' }).click();
  await pin(page, '9999');
  const status = pad.getByRole('status');
  await expect(status).toContainText('Not this one.');
  expect(await status.evaluate((el) => getComputedStyle(el).fontSize)).toBe('13px');
  await pin(page, '1234');
  await expect(pad).toHaveCount(0);
  await expect(page.locator('[data-profile="default"]').getByRole('button', { name: 'Set a PIN' })).toBeVisible();
});

test('a help topic names itself in the header line and has no in-page title', async ({ page }) => {
  await page.goto('/#/help/system');
  const article = page.locator('article[data-topic="system"]');
  await expect(article).toBeVisible();
  await expect(article.locator('h3.title')).toHaveCount(0);
  await expect(page.locator('body')).toContainText(/Help - /);
  expect(await article.evaluate((el) => el.getBoundingClientRect().width)).toBeLessThanOrEqual(720);
});
