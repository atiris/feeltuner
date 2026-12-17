import { expect, gotoSettings, test } from './fixtures';

test('a settings row toggle persists after a reload', async ({ page }) => {
  await gotoSettings(page);
  const row = page.getByTestId('sound-settings').locator('.srow').first();
  const toggle = row.getByRole('switch', { name: 'Gentle tone' });
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-checked', 'true');

  await page.reload();
  await expect(page.getByTestId('sound-settings').getByRole('switch', { name: 'Gentle tone' })).toHaveAttribute('aria-checked', 'true');
});
