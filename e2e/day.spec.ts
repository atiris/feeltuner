import { expect, rateDay, test } from './fixtures';

test('rating today twice keeps one day record, shown in the journal and Patterns', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const rate = async (digits: Record<string, number>, saved = false): Promise<void> => {
    await page.goto('/#/');
    await page.getByRole('button', { name: 'Misty' }).click();
    await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
    const dialog = page.getByRole('dialog', { name: 'New entry' });
    await dialog.locator('[data-kind="day"]').click();
    const record = dialog.locator('[data-role="day-record"]');
    // A saved day opens its rated rows closed once it is read (decrypted); rate only after that.
    if (saved) await expect(record.locator('[data-area="overall"] [data-role="day-open"]')).toBeVisible();
    for (const [area, value] of Object.entries(digits)) {
      await rateDay(record, area, value);
    }
    await dialog.locator('[data-role="confirm"]').click();
    await expect(dialog).toHaveCount(0);
  };

  await rate({ overall: 7, partner: 5 });
  await rate({ overall: 4 }, true);

  await page.goto('/#/journal');
  const rows = page.locator('.row.record[data-kind="day"]');
  await expect(rows).toHaveCount(1);
  await expect(rows.locator('[data-role="record-summary"]')).toHaveText('All in all 4 · Partner 5');

  await page.goto('/#/journal/stats');
  await expect(page.getByTestId('stats-days').locator('li')).toHaveCount(2);
});

test('the day scale shows one area at a time and setting a value moves nothing', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="day"]').click();
  const record = dialog.locator('[data-role="day-record"]');
  const slider = record.getByRole('slider');
  await expect(slider).toHaveCount(1);
  const before = await slider.boundingBox();
  await rateDay(record, 'overall', 3);
  await expect(slider).toHaveAttribute('aria-valuenow', '3');
  expect(await slider.boundingBox()).toEqual(before);
  await record.locator('[data-role="day-next"]').click();
  await expect(record.locator('[data-area="partner"]').getByRole('slider')).toHaveCount(1);
  await expect(slider).toHaveCount(1);
});
