import { expect, test } from './fixtures';

test('the people record switches steps on the track and its scales fill the column', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="people"]').dispatchEvent('click');
  const record = dialog.locator('[data-role="people-record"]');

  await record.locator('[data-group="work"]').click();
  await record.locator('[data-step="atmosphere"]').click();
  await expect(record.locator('[data-step="atmosphere"]')).toHaveAttribute('aria-selected', 'true');
  const warmth = record.locator('[data-atmosphere="warmth"]');
  await warmth.getByRole('slider').press('End');
  await expect(warmth.getByRole('slider')).toHaveAttribute('aria-valuenow', '5');
  const [column, scale] = await Promise.all([record.boundingBox(), warmth.locator('.scale').boundingBox()]);
  expect(scale!.width).toBeGreaterThan(column!.width - 20);

  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);
});
