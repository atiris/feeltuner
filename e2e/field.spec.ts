import { expect, test } from './fixtures';

test('a pool dragged onto another merges with it', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/#/lab');
  await expect(page.locator('canvas')).toHaveAttribute('data-tier', /high|low|static/);
  const pools = page.getByTestId('pools');
  await expect(pools).toHaveText(/4$/);

  // The lab seeds a calm pool top left and a connection pool bottom left of its free area.
  const [from, to] = await page.evaluate(() => {
    const top = document.querySelector('.hint')!.getBoundingClientRect().bottom;
    const panel = document.querySelector('.panel')!.getBoundingClientRect();
    const wide = innerWidth >= 900;
    const right = wide ? innerWidth - 340 : innerWidth;
    const bottom = wide ? innerHeight : panel.top;
    const at = (fx: number, fy: number) => ({ x: right * fx, y: top + (bottom - top) * fy });
    return [at(0.2, 0.22), at(0.25, 0.8)];
  });
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(from.x + ((to.x - from.x) * i) / 12, from.y + ((to.y - from.y) * i) / 12);
  }
  await page.mouse.up();
  await expect(pools).toHaveText(/3$/, { timeout: 5000 });

  // Tapping empty space spills without errors.
  await page.mouse.click(to.x + 120, from.y);
  expect(errors).toEqual([]);
});

test('home shows my city: quiet water before the first log, the district after, a tap opens the city', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  const city = page.getByTestId('home-city');
  await expect(city).toContainText('Nothing logged yet');
  await page.getByTestId('home-drops').getByRole('button', { name: 'Worry' }).click();
  await expect(page.getByRole('button', { name: 'Skip' })).toBeVisible();
  await page.goto('/');
  await expect(page.getByTestId('home-city-here')).toHaveText('Storm quarter');
  await expect(page.getByTestId('city-light')).toHaveCount(1);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
  await city.click();
  await expect(page).toHaveURL(/#\/journal\/city$/);
  await expect(page.getByTestId('city-here')).toHaveText('Storm quarter');
  expect(errors).toEqual([]);
});
