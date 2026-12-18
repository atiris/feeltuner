import { expect, test } from './fixtures';

test('quick-add from home logs an entry and undo removes it', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The first log of a day earns a short reward moment; a tap ends it.
  await page.addLocatorHandler(page.getByTestId('reward-moment'), (moment) => moment.click());

  // Home shows the eight basic drops in two rows of four, no menu needed.
  await page.goto('/#/');
  const drops = page.getByTestId('home-drops');
  await expect(drops.locator('button[data-concept]')).toHaveCount(8);
  const tops = await drops.locator('li').evaluateAll((els) => els.map((el) => Math.round(el.getBoundingClientRect().top)));
  expect(new Set(tops.slice(0, 4)).size + new Set(tops.slice(4)).size).toBe(2);
  expect(tops[4]).toBeGreaterThan(tops[0]!);
  const first = drops.locator('button[data-concept]').first();
  const concept = (await first.getAttribute('data-concept'))!;
  const label = (await first.textContent())!.trim();
  const sizes = async (): Promise<string[]> =>
    drops.locator('button[data-concept] .dot').evaluateAll((els) =>
      els.map((el) => `${Math.round(el.getBoundingClientRect().width)}x${Math.round(el.getBoundingClientRect().height)}`),
    );
  const before = await sizes();

  // A tap logs it: the others fade, none changes size, the body step opens, the toast offers undo.
  await drops.locator(`button[data-concept="${concept}"]`).click();
  expect(await sizes()).toEqual(before);
  await expect(page.getByRole('status')).toContainText(`Logged: ${label}`);
  await expect(drops.locator('li.aside')).toHaveCount(7);
  await expect(page.getByTestId('body-after')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByTestId('body-after')).toHaveCount(0);
  await expect(drops.locator('li.aside')).toHaveCount(0);
  await page.goto('/#/journal');
  await expect(page.getByTestId('journal-empty')).toBeVisible();

  // Logged again and the optional steps skipped: the entry stays, the row comes back.
  await page.goto('/#/');
  await drops.locator(`button[data-concept="${concept}"]`).click();
  await expect(page.getByRole('status')).toContainText(`Logged: ${label}`);
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(drops.getByRole('button', { name: 'Body signals' })).toBeVisible();
  await expect(drops.locator(`button[data-concept="${concept}"]`)).toBeEnabled();
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);

  expect(errors).toEqual([]);
});

test('a tap on Joy saves an entry on home without opening the composer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addLocatorHandler(page.getByTestId('reward-moment'), (moment) => moment.click());
  await page.goto('/#/');
  await page.getByTestId('home-drops').getByRole('button', { name: 'Joy' }).click();
  await expect(page.getByRole('status')).toContainText('Logged: Joy');
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
});
