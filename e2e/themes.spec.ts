import { expect, gotoSettings, test } from './fixtures';

const root = (page: import('@playwright/test').Page) => page.locator('html');

test('the theme and contrast switches apply at once and persist', async ({ page }) => {
  await gotoSettings(page);
  await expect(root(page)).toHaveAttribute('data-theme', 'light');
  await expect(root(page)).toHaveAttribute('data-contrast', 'standard');

  await page.getByTestId('theme-row').getByRole('button', { name: 'Dark' }).click();
  await expect(root(page)).toHaveAttribute('data-theme', 'dark');
  await page.getByTestId('contrast-row').getByRole('button', { name: 'High' }).click();
  await expect(root(page)).toHaveAttribute('data-contrast', 'high');

  await page.reload();
  await expect(root(page)).toHaveAttribute('data-theme', 'dark');
  await expect(root(page)).toHaveAttribute('data-contrast', 'high');
});

test('Auto follows the system scheme and its contrast request', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await gotoSettings(page);
  await page.getByTestId('theme-row').getByRole('button', { name: 'Auto' }).click();
  await expect(root(page)).toHaveAttribute('data-theme', 'dark');
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(root(page)).toHaveAttribute('data-theme', 'light');

  await page.emulateMedia({ contrast: 'more' });
  await expect(root(page)).toHaveAttribute('data-contrast', 'high');
  await expect(page.getByTestId('contrast-row')).toContainText('Your device asks for high contrast.');

  await page.getByTestId('theme-row').getByRole('button', { name: 'Light' }).click();
  await expect(root(page)).toHaveAttribute('data-contrast', 'standard');
});
