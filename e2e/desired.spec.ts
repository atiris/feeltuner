import { expect, gotoMe, logFeeling, rateDay, test, type Page } from './fixtures';

const day = (d: number): Date => new Date(2026, 2, d, 10, 0);

/** A day record with the "nature" environment chip, through the composer. */
async function logNature(page: Page): Promise<void> {
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="day"]').click();
  const record = dialog.locator('[data-role="day-record"]');
  await rateDay(record, 'overall', 5);
  await record.locator('[data-env="nature"]').click();
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);
}

test('calm chosen as the desired state: what now shows what preceded my own calm days', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.clock.setFixedTime(day(1));
  await gotoMe(page);
  await page.locator('[data-testid="me-desired"] [data-desired="calm"]').click();
  await expect(page.locator('[data-testid="me-desired"] [data-desired="calm"]')).toHaveAttribute('aria-pressed', 'true');

  // Three moves into calm: a worried day, a worried day out in nature, then a calm day.
  for (const start of [1, 4, 7]) {
    await page.clock.setFixedTime(day(start));
    await logFeeling(page, 'worry');
    await page.clock.setFixedTime(day(start + 1));
    await logFeeling(page, 'worry');
    await logNature(page);
    await page.clock.setFixedTime(day(start + 2));
    await logFeeling(page, 'calm');
  }
  // Today is not calm yet.
  await page.clock.setFixedTime(day(10));
  await logFeeling(page, 'worry');

  await page.goto('/#/');
  await expect(page.getByTestId('home-desired')).toHaveText('toward calm');

  await page.goto('/#/journal');
  await page.locator('.row[data-entry]').first().click();
  await page.getByRole('button', { name: 'What now' }).click();
  const card = page.getByRole('dialog', { name: 'What now' }).getByTestId('whatnow-desired');
  await expect(card.getByRole('heading')).toHaveText('What has helped you toward calm before');
  await expect(card.locator('[data-path="env:nature"]')).toHaveText('Nature - before 3 of 3 calm days');

  expect(errors).toEqual([]);
});
