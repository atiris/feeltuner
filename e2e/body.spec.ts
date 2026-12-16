import { expect, test } from './fixtures';

test('quick log a feeling, mark chest + tight in two taps, see it in the journal', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('worry');
  await page.locator('.tile[data-concept="worry"]').click();
  await expect(page.getByRole('status')).toContainText('Logged');

  // The body step follows the save: a region, then how it feels there.
  const after = page.getByTestId('body-after');
  await after.locator('[data-region="chest"]').click();
  await after.locator('[data-sensation="tight"]').click();
  await expect(after.locator('[data-region="chest"]')).toHaveAttribute('aria-pressed', 'true');
  await after.getByRole('button', { name: 'Done' }).click();
  await expect(after).toHaveCount(0);

  // The area step rewrites the same entry: the body marks must survive it.
  const areas = page.getByTestId('area-after');
  await areas.locator('[data-area="work"]').click();
  await areas.getByRole('button', { name: 'Done' }).click();

  await page.goto('/#/journal');
  await expect(page.getByTestId('journal-body')).toHaveAttribute('aria-label', 'In the body: chest tight');

  expect(errors).toEqual([]);
});
