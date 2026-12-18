import { expect, test } from './fixtures';

test('home drills down to a fine feeling, a second tap pours it and undo removes it', async ({ page }) => {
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

  // A tap marks Sadness and unfolds its children; one more level, then back by the crumb and the browser.
  const marked = drops.locator('button[data-marked]');
  // A tap that comes within the double-tap time on the same spot pours the feeling the last tap marked: wait it out.
  const mark = async (id: string): Promise<void> => {
    await drops.locator(`button[data-concept="${id}"]`).click();
    await page.waitForTimeout(450);
  };
  await mark('sadness');
  await expect(marked).toHaveAttribute('data-concept', 'sadness');
  await expect(drops.getByText('Tap again to pour it into Misty')).toBeVisible();
  const children = drops.locator('li button[data-concept]');
  expect(await children.count()).toBeGreaterThanOrEqual(2);
  const boxes = await children.evaluateAll((els) =>
    els.map((el) => {
      const hit = el.getBoundingClientRect();
      const dot = el.querySelector('.dot')!.getBoundingClientRect();
      return Math.min(hit.width, hit.height) >= 48 && dot.width >= 52 && dot.width <= 60;
    }),
  );
  expect(boxes.every(Boolean)).toBe(true);
  await mark('dejection');
  await expect(marked).toHaveAttribute('data-concept', 'dejection');
  await page.goBack();
  await expect(marked).toHaveAttribute('data-concept', 'sadness');
  await expect(page).toHaveURL(/#\/$/);
  await mark('dejection');
  await mark('emptiness');
  await drops.getByRole('button', { name: 'All', exact: true }).click();
  await expect(marked).toHaveCount(0);
  await expect(drops.locator('button[data-concept]')).toHaveCount(8);

  // Two taps on a basic feeling log it: the body step opens, undo takes it back.
  await mark('anger');
  await marked.click();
  await expect(page.getByRole('status')).toContainText('Logged: Anger');
  await expect(page.getByTestId('body-after')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByTestId('body-after')).toHaveCount(0);
  await expect(drops.locator('button[data-concept]')).toHaveCount(8);
  await page.goto('/#/journal');
  await expect(page.getByTestId('journal-empty')).toBeVisible();

  // Down to Emptiness, poured by a tap on Misty, the optional steps skipped: the entry stays.
  await page.goto('/#/');
  await mark('sadness');
  await mark('dejection');
  await mark('emptiness');
  await page.getByRole('button', { name: 'Pour into Misty' }).click();
  await expect(page.getByRole('status')).toContainText('Logged: Emptiness');
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(drops.getByRole('button', { name: 'Body signals' })).toBeVisible();
  await expect(drops.locator('button[data-concept]')).toHaveCount(8);
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);

  expect(errors).toEqual([]);
});

test('a quick double tap on Joy saves it on home without opening the composer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addLocatorHandler(page.getByTestId('reward-moment'), (moment) => moment.click());
  await page.goto('/#/');
  await page.getByTestId('home-drops').getByRole('button', { name: 'Joy' }).dblclick();
  await expect(page.getByRole('status')).toContainText('Logged: Joy');
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
});

test('a group of two feelings gets one person and lands as one journal entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addLocatorHandler(page.getByTestId('reward-moment'), (moment) => moment.click());
  await page.goto('/#/');
  await page.getByTestId('home-drops').getByRole('button', { name: 'Joy' }).dblclick();
  await expect(page.getByTestId('body-after')).toBeVisible();

  // Another feeling during the body question: the sheet drills like home, the second tap adds it.
  await page.getByTestId('group-add').click();
  const sheet = page.getByRole('dialog');
  await sheet.locator('button[data-concept="anger"]').click();
  await page.waitForTimeout(450);
  await sheet.locator('button[data-marked]').click();
  await expect(page.getByTestId('feeling-group').locator('button[data-concept]')).toHaveCount(2);
  await expect(page.getByRole('status')).toContainText('Logged: Joy, Anger');

  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByTestId('area-after').getByRole('heading')).toHaveText('Towards whom?');
  await page.getByTestId('area-after').locator('[data-area="partner"]').click();
  await page.getByTestId('area-after').getByRole('button', { name: 'Done' }).click();

  await page.goto('/#/journal');
  const rows = page.locator('.row[data-entry]');
  await expect(rows).toHaveCount(1);
  await expect(rows).toContainText('Partner');
});
