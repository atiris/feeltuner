import { expect, test } from './fixtures';

test('rating today twice keeps one day record, shown in the journal and Patterns', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const rate = async (digits: Record<string, number>): Promise<void> => {
    await page.goto('/#/');
    await page.getByRole('button', { name: 'Misty' }).click();
    const dialog = page.getByRole('dialog', { name: 'New entry' });
    await dialog.locator('[data-kind="day"]').click();
    const record = dialog.locator('[data-role="day-record"]');
    for (const [area, value] of Object.entries(digits)) {
      await record.locator(`[data-area="${area}"]`).getByRole('radio').nth(value).click();
    }
    await dialog.locator('[data-role="confirm"]').click();
    await expect(dialog).toHaveCount(0);
  };

  await rate({ overall: 7, partner: 5 });
  await rate({ overall: 4 });

  await page.goto('/#/journal');
  const rows = page.locator('.row.record[data-kind="day"]');
  await expect(rows).toHaveCount(1);
  await expect(rows.locator('[data-role="record-summary"]')).toHaveText('All in all 4 · Partner 5');

  await page.goto('/#/journal/stats');
  await expect(page.getByTestId('stats-days').locator('li')).toHaveCount(2);
});
