import { expect, gotoMe, test } from './fixtures';

test('thoughts are parked, one comes back as a bead, one is let go and one is done', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();

  await gotoMe(page);
  await page.getByRole('switch', { name: 'Mental load and thought parking' }).click();

  await page.goto('/#/park');
  const input = page.getByTestId('park-input');
  await expect(input).toBeFocused();
  await input.fill('Call the plumber');
  await page.getByTestId('park-add').click();
  await expect(input).toBeFocused();
  await input.fill('Is the report good enough');
  await page.getByTestId('park-add').click();
  await expect(page.getByTestId('park-row')).toHaveCount(2);

  // The newest is first: give it a time to come back in a minute.
  const first = page.getByTestId('park-row').first();
  await first.getByTestId('park-open').click();
  await page.getByTestId('park-back-pick').click();
  await page.getByTestId('park-time').fill(await page.evaluate(() => {
    const at = new Date(Date.now() + 60_000);
    at.setMinutes(at.getMinutes() - at.getTimezoneOffset());
    return at.toISOString().slice(0, 16);
  }));
  await page.getByTestId('park-time-set').click();
  await expect(first.getByTestId('park-back')).toBeVisible();

  await page.goto('/#/');
  await expect(page.getByTestId('park-bead')).toHaveCount(0);
  await page.clock.fastForward('02:00');
  await expect(page.getByTestId('park-bead')).toBeVisible();
  await page.getByTestId('park-bead').click();
  await expect(page).toHaveURL(/#\/park\/due$/);
  await expect(page.getByTestId('park-row')).toHaveCount(1);
  await expect(page.getByTestId('park-row')).toContainText('Is the report good enough');

  // Let it go, then mark the other done.
  await page.getByTestId('park-open').click();
  await page.getByTestId('park-letgo').click();
  await expect(page.getByTestId('park-empty')).toBeVisible();
  await page.goto('/#/park');
  await expect(page.getByTestId('park-row')).toHaveCount(1);
  await page.getByTestId('park-open').click();
  await page.getByTestId('park-done').click();
  await expect(page.getByTestId('park-empty')).toBeVisible();

  expect(errors).toEqual([]);
});
