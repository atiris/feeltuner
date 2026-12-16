import { expect, gotoSettings, test, type Page } from './fixtures';

const day = (d: number): Date => new Date(2026, 2, d, 10, 0);

async function logCalm(page: Page): Promise<void> {
  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('calm');
  await page.locator('.tile[data-concept="calm"]').click();
  await expect(page.getByRole('status')).toContainText('Logged: Calm');
  // The body and life-area questions after a save are optional.
  await page.getByRole('button', { name: 'Skip' }).click();
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByLabel('Search a feeling')).toBeVisible();
}

test('three logged days with a gap give three drops, and the gap costs nothing', async ({ page, context }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // Day one: the first log earns the day's drop with a short moment; tapping ends it.
  await page.clock.setFixedTime(day(10));
  await logCalm(page);
  await expect(page.getByTestId('reward-moment')).toBeVisible();
  await page.getByTestId('reward-moment').click();
  await expect(page.getByTestId('reward-moment')).toHaveCount(0);

  // A second log the same day earns nothing new.
  await logCalm(page);
  await expect(page.getByTestId('reward-moment')).toHaveCount(0);

  // Day two is skipped; days three and four each earn their drop as if nothing was missed.
  for (const d of [12, 13]) {
    await page.clock.setFixedTime(day(d));
    await logCalm(page);
    await expect(page.getByTestId('reward-moment')).toBeVisible();
  }

  await page.goto('/#/collection');
  const shelf = page.getByTestId('shelf');
  await expect(shelf.locator('.day')).toHaveCount(3);
  await expect(shelf.locator('.day[data-day="2026-03-11"]')).toHaveCount(0);

  // The gentle reminder is off until chosen; turning it on offers a time.
  await context.grantPermissions(['notifications']);
  await gotoSettings(page);
  const reminder = page.getByTestId('reminder-settings');
  await expect(reminder.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  await reminder.getByRole('switch').click();
  await expect(reminder.getByLabel('Time')).toHaveValue('20:00');

  expect(errors).toEqual([]);
});
