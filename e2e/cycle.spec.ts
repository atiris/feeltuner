import { expect, gotoMe, test } from './fixtures';

test('cycle log: switched on in Fine-tuning, three periods logged, an estimate and the fertile days appear', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/#/cycle');
  await expect(page.getByTestId('cycle-off')).toBeVisible();

  await gotoMe(page);
  await page.getByRole('switch', { name: 'Family planning and cycle' }).click();

  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Cycle' }).click();
  await expect(page.getByTestId('cycle-page')).toBeVisible();
  await expect(page.getByTestId('cycle-estimate')).toContainText('three periods');

  const logDay = async (): Promise<void> => {
    await page.locator('[data-day$="-03"]').click();
    await page.getByTestId('cycle-period').check();
    await page.getByRole('button', { name: 'Medium', exact: true }).click();
    await page.getByTestId('cycle-save').click();
    await expect(page.locator('[data-day$="-03"]')).toHaveAttribute('data-phase', 'period');
  };
  await page.getByRole('button', { name: 'Previous month' }).click();
  await page.getByRole('button', { name: 'Previous month' }).click();
  await logDay();
  await page.getByRole('button', { name: 'Next month' }).click();
  await logDay();
  await page.getByRole('button', { name: 'Next month' }).click();
  await logDay();

  await expect(page.getByTestId('cycle-estimate')).toContainText('Next period expected around');
  await expect(page.getByTestId('cycle-estimate')).toContainText('Fertile days around');
  await expect(page.locator('[data-phase="fertile"]').first()).toBeVisible();
  expect(errors).toEqual([]);
});
