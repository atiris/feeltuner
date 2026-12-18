import { expect, rateDay, test } from './fixtures';

test('a day is tagged with signed energy sources and they are saved', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="day"]').click();
  const record = dialog.locator('[data-role="day-record"]');
  await rateDay(record, 'overall', 6);

  // One tap gives energy (+), two take it (-), three clear it.
  const nature = record.locator('[data-source="nature"]');
  const screens = record.locator('[data-source="screens"]');
  await nature.click();
  await expect(nature).toHaveAttribute('data-sign', '+');
  await screens.click();
  await screens.click();
  await expect(screens).toHaveAttribute('data-sign', '-');

  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  // Reopening the day brings the tags back.
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  await dialog.locator('[data-kind="day"]').click();
  await expect(dialog.locator('[data-source="nature"]')).toHaveAttribute('data-sign', '+');
  await expect(dialog.locator('[data-source="screens"]')).toHaveAttribute('data-sign', '-');
});
