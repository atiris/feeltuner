import { expect, gotoMe, openMe, test } from './fixtures';

test('chosen values bring the weekly compass bead on the chosen day until the record is made', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // A Sunday, the default compass day.
  await page.clock.install({ time: new Date('2026-12-13T10:00:00') });

  await gotoMe(page);
  await page.getByRole('switch', { name: 'Weekly values compass' }).click();
  await openMe(page);
  for (const id of ['family', 'calm', 'courage']) await page.locator(`[data-testid="me-values"] [data-value="${id}"]`).click();

  await page.goto('/#/');
  await expect(page.getByTestId('compass-bead')).toBeVisible();
  await page.getByTestId('compass-bead').click();
  await expect(page).toHaveURL(/#\/compass$/);
  await expect(page.getByTestId('compass-save')).toBeDisabled();
  await page.locator('[data-value="family"] [data-digit="8"]').click();
  await page.locator('[data-value="calm"] [data-digit="2"]').click();
  await page.getByTestId('compass-note').fill('A loud week');
  await page.getByTestId('compass-save').click();

  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByTestId('compass-bead')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the environment chips of a day are saved and come back', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="day"]').click();
  const record = dialog.locator('[data-role="day-record"]');
  await record.locator('[data-area="overall"]').getByRole('radio').nth(6).click();
  await record.locator('[data-env="outside"]').click();
  await record.locator('[data-env="daylight"]').click();
  await expect(record.locator('[data-env="outside"]')).toHaveAttribute('aria-pressed', 'true');
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: 'Misty' }).click();
  await dialog.locator('[data-kind="day"]').click();
  await expect(dialog.locator('[data-env="outside"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(dialog.locator('[data-env="screens"]')).toHaveAttribute('aria-pressed', 'false');
});
