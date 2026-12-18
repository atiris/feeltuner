import { expect, logFeeling, rateDay, test } from './fixtures';

const day = (d: number): Date => new Date(2026, 2, d, 10, 0);

test('a best moment and a win come back in what now after three low days', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // Rate the day, then answer the anchor rows one at a time.
  await page.clock.setFixedTime(day(10));
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="day"]').click();
  const record = dialog.locator('[data-role="day-record"]');
  await rateDay(record, 'overall', 6);
  await expect(record.locator('[data-role="anchor-question"]')).toHaveText('What was the best moment today?');
  await record.locator('[data-role="anchor-input"]').fill('Coffee in the sun');
  await record.locator('[data-role="anchor-add"]').click();
  await expect(record.locator('[data-role="anchor-question"]')).toHaveText('Anything that moved you forward?');
  await record.locator('[data-role="anchor-input"]').fill('Called the bank');
  await record.locator('[data-role="anchor-add"]').click();
  await record.locator('[data-role="anchor-skip"]').click();
  await expect(record.locator('[data-role="anchor-question"]')).toHaveText('Something you are grateful for?');
  await record.locator('[data-role="anchor-skip"]').click();
  await expect(record.locator('[data-role="anchor-question"]')).toHaveCount(0);
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  // The shelf lists both texts, newest first.
  await page.goto('/#/journal');
  await page.getByTestId('anchor-shelf').locator('summary').click();
  await expect(page.getByTestId('anchor-shelf').locator('[data-role="anchor-open"]')).toHaveCount(2);

  // Three low days in a row.
  for (const d of [11, 12, 13]) {
    await page.clock.setFixedTime(day(d));
    await logFeeling(page, 'anger');
  }

  const openWhatNow = async () => {
    await page.goto('/#/journal');
    await page.locator('.row[data-entry]').first().click();
    await page.getByRole('button', { name: 'What now' }).click();
    return page.getByRole('dialog', { name: 'What now' });
  };
  const first = await openWhatNow();
  await expect(first.getByTestId('whatnow-anchor')).toContainText('Coffee in the sun');
  await first.getByRole('button', { name: 'Close' }).click();

  // The same text is not shown twice in a day: the win follows.
  const second = await openWhatNow();
  await expect(second.getByTestId('whatnow-anchor')).toContainText('Called the bank');

  expect(errors).toEqual([]);
});
