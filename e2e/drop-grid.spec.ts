import type { Locator } from '@playwright/test';
import { expect, test } from './fixtures';

/** Rounded top edges of the cells, in order. */
const tops = (cells: Locator): Promise<number[]> =>
  cells.evaluateAll((els: Element[]) => els.map((el) => Math.round(el.getBoundingClientRect().top)));

/** Each feeling's drop width and its cell's width (a drop's size jitters a little by feeling). */
const sizes = (grid: Locator): Promise<Record<string, [number, number]>> =>
  grid.locator('[data-concept]').evaluateAll((els: Element[]) =>
    Object.fromEntries(
      els.map((el) => [(el as HTMLElement).dataset.concept, [(el.querySelector('.dot') as HTMLElement).offsetWidth, (el.closest('li') as HTMLElement).offsetWidth]]),
    ),
  );

test('home and the finder share one drop grid, and a long press opens the feeling card', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const cols = page.viewportSize()!.width <= 480 ? 3 : 4;

  // Home: three drops a row on a phone, four wider.
  await page.goto('/#/');
  const home = page.getByTestId('home-drops');
  const homeCells = home.locator('li');
  await expect(homeCells).toHaveCount(8);
  const homeTops = await tops(homeCells);
  expect(new Set(homeTops.slice(0, cols)).size).toBe(1);
  expect(homeTops[cols]).toBeGreaterThan(homeTops[0]!);
  const homeSizes = await sizes(home);

  // The finder's results: the same grid and drop size, the area ending above the sheet.
  await page.locator('[data-bead="search"]').click();
  const found = page.getByTestId('finder-found');
  const foundCells = found.locator('li');
  await expect(foundCells).toHaveCount(12);
  const foundTops = await tops(foundCells);
  expect(new Set(foundTops.slice(0, cols)).size).toBe(1);
  expect(foundTops[cols]).toBeGreaterThan(foundTops[0]!);
  const foundSizes = await sizes(found);
  const shared = Object.keys(foundSizes).filter((id) => id in homeSizes);
  expect(shared.length).toBeGreaterThan(0);
  for (const id of shared) expect(foundSizes[id]).toEqual(homeSizes[id]);
  const sheetTop = await page.locator('[data-finder]').evaluate((el) => el.getBoundingClientRect().top);
  const areaBottom = await page.locator('.stack').evaluate((el) => el.getBoundingClientRect().bottom);
  expect(areaBottom).toBeLessThanOrEqual(sheetTop);
  await page.keyboard.press('Escape');
  await expect(found).toHaveCount(0);

  // A still press of half a second opens the card and chooses nothing; a tap still marks.
  const joy = home.locator('button[data-concept="joy"]');
  await joy.hover();
  await page.mouse.down();
  await page.waitForTimeout(700);
  await page.mouse.up();
  await expect(page.getByTestId('concept-card')).toBeVisible();
  await expect(home.locator('[data-marked]')).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(page.getByTestId('concept-card')).toHaveCount(0);
  await joy.click();
  await expect(home.locator('[data-marked]')).toHaveAttribute('data-concept', 'joy');

  expect(errors).toEqual([]);
});

test("home's area follows the window while Misty's menu is open", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: 560 });
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  const menu = page.getByTestId('misty-menu');
  await expect(menu).toBeVisible();
  const gap = async (): Promise<number> => {
    const menuTop = await menu.evaluate((el) => el.getBoundingClientRect().top);
    const areaBottom = await page.locator('.stack').evaluate((el) => el.getBoundingClientRect().bottom);
    return Math.round(menuTop - areaBottom);
  };
  expect(await gap()).toBe(16);
  // Taller: the area grows down to the menu instead of keeping the height it had.
  await page.setViewportSize({ width, height: height + 200 });
  await expect.poll(gap).toBe(16);
});
