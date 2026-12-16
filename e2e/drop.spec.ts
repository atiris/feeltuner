import { expect, test } from './fixtures';

test('the drop lab renders the drop and switches tiers without errors', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/#/lab');
  const canvas = page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-tier', /high|low|static/);

  // Press the drop where the lab placed it (the hint renders after the canvas).
  await expect(page.locator('.hint')).toBeVisible();
  const place = await page.evaluate(() => {
    const hint = document.querySelector('.hint')!.getBoundingClientRect();
    return { x: innerWidth >= 900 ? (innerWidth - 340) / 2 : innerWidth / 2, y: hint.bottom };
  });
  await page.mouse.move(place.x, place.y + 60);
  await page.mouse.down();
  await page.mouse.up();

  await page.getByTestId('tier').selectOption('static');
  await expect(canvas).toHaveAttribute('data-kind', '2d');
  await page.getByTestId('tier').selectOption('high');
  await expect(canvas).toHaveAttribute('data-tier', /high|static/);
  expect(errors).toEqual([]);
});
