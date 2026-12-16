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

test('home is a playground: pools drag and flick, a tap splashes', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  await expect(page.getByText('How do you feel? Tap the drop.')).toBeVisible();
  await expect(page.locator('canvas')).toHaveAttribute('data-tier', /high|low|static/);
  const pond = (await page.getByTestId('home-pond').boundingBox())!;
  // An empty day floats three drops of clear water in a ring; the first sits at the top.
  const top = { x: pond.x + pond.width / 2, y: pond.y + pond.height / 2 - Math.min(pond.width, pond.height) * 0.36 };
  await page.mouse.move(top.x, top.y);
  await page.mouse.down();
  for (let i = 1; i <= 8; i++) await page.mouse.move(top.x - i * 8, top.y + i * 16);
  await page.mouse.up();
  await page.mouse.click(pond.x + pond.width - 30, pond.y + 30);
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollHeight - innerHeight)).toBe(0);
  expect(errors).toEqual([]);
});
