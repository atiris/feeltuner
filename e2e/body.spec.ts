import { expect, pourFeeling, test } from './fixtures';

test('mark chest + tight while composing a feeling, see it in the journal', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  const dialog = await pourFeeling(page, 'worry');
  // Misty asks where it comes from; back leaves it unanswered.
  await dialog.locator('[data-role="back"]').click();
  await dialog.locator('[data-drop="context:body"]').click();
  await dialog.locator('[data-region="chest"]').click();
  await dialog.locator('[data-sensation="tight"]').click();
  await expect(dialog.locator('[data-region="chest"]')).toHaveAttribute('aria-pressed', 'true');
  await dialog.locator('[data-role="panel-done"]').click();
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  await page.goto('/#/journal');
  await expect(page.getByTestId('journal-body')).toHaveAttribute('aria-label', 'In the body: chest tight');

  expect(errors).toEqual([]);
});
