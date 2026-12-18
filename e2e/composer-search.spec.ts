import { expect, test } from './fixtures';

test('the composer search narrows the drops by filter and by questions', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await expect(dialog.locator('[data-role="choice"][data-drop^="section:"]')).toHaveCount(1);

  // Filter: chips replace the ring with the feelings that fit.
  await dialog.locator('[data-role="search"]').click();
  await dialog.getByRole('tab', { name: 'Filter' }).click();
  await dialog.locator('[data-filter="unpleasant"]').click();
  await dialog.locator('[data-filter="future"]').click();
  const drops = dialog.locator('[data-role="choice"]');
  await expect(drops.first()).toHaveAttribute('data-drop', /^concept:/);
  await expect(dialog.locator('[data-drop^="section:"]')).toHaveCount(0);
  await dialog.locator('[data-role="panel-done"]').click();

  // A found feeling is marked and poured as usual; back returns to the found drops.
  const first = (await drops.first().getAttribute('data-drop'))!;
  await dialog.locator(`[data-drop="${first}"]`).click();
  await expect(dialog.locator('[data-role="marked"]')).toHaveAttribute('data-drop', first);
  await dialog.locator('[data-role="back"]').click();
  await expect(dialog.locator('[data-role="marked"]')).toHaveCount(0);
  await dialog.locator(`[data-drop="${first}"]`).click();
  await page.getByRole('button', { name: 'Pour into Misty' }).click();
  await expect(dialog.locator('[data-role="confirm"]')).toBeEnabled();
  // Misty asks where it comes from; back leaves it unanswered.
  await dialog.locator('[data-role="back"]').click();

  // Questions: answering marks the leading feeling.
  await dialog.locator('[data-role="search"]').click();
  await dialog.getByRole('tab', { name: 'Questions' }).click();
  for (let i = 0; i < 6 && (await dialog.locator('[data-role="marked"]').count()) === 0; i++) {
    await dialog.getByRole('button', { name: 'Yes', exact: true }).click();
  }
  await expect(dialog.locator('[data-role="marked"]')).toHaveAttribute('data-drop', /^concept:/);
  expect(errors).toEqual([]);
});
