import { expect, test } from './fixtures';

test('the design catalogue renders every component, reached from settings about', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/#/settings/about');
  await page.getByTestId('about-design').click();
  await expect(page).toHaveURL(/#\/design$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Design manual');
  const catalogue = page.getByTestId('design');
  await expect(catalogue.locator('section')).toHaveCount(14);
  await expect(catalogue.getByRole('switch')).toHaveCount(3);

  await page.getByTestId('design-sheet-open').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: 'Done' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  expect(errors).toEqual([]);
});
