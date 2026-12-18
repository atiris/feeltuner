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
  await dialog.locator('[data-spot="front.chest"]').click();
  await page.getByTestId('body-spot-panel').getByRole('button', { name: 'tightness', exact: true }).click();
  await page.getByLabel('Close', { exact: true }).click();
  await dialog.locator('[data-role="panel-done"]').click();
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  await page.goto('/#/journal');
  await expect(page.getByTestId('journal-body')).toHaveAttribute('aria-label', 'In the body: chest tightness, Worry');

  expect(errors).toEqual([]);
});

test('body page: two marks, energy and sleep, saved as a body record in the journal', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/#/body');
  await expect(page.getByTestId('body-page')).toBeVisible();
  const mark = async (spot: string, sensations: string[]): Promise<void> => {
    await page.locator(`[data-spot="${spot}"]`).click();
    const panel = page.getByTestId('body-spot-panel');
    await expect(panel).toContainText('Moderately · 3/5');
    for (const s of sensations) await panel.getByRole('button', { name: s, exact: true }).click();
    await page.getByLabel('Close', { exact: true }).click();
  };
  await mark('front.chest', ['tightness', 'pressure']);
  await expect(page.getByTestId('body-mark').first()).toContainText('tightness, pressure · Moderately · 3/5');
  await page.locator('[data-spot="back.lower-back"]').click();
  const panel = page.getByTestId('body-spot-panel');
  await panel.getByRole('button', { name: 'ache', exact: true }).click();
  await panel.locator('button.pick').first().click();
  await panel.locator('[data-marked]').click();
  await expect(page.getByTestId('body-spot-feelings').getByRole('button')).toHaveCount(1);
  await page.getByLabel('Close', { exact: true }).click();
  await expect(page.getByTestId('body-mark')).toHaveCount(2);
  await page.getByRole('button', { name: /^Remove/ }).last().click();
  await expect(page.getByTestId('body-mark')).toHaveCount(1);
  await mark('back.lower-back', ['ache']);
  await expect(page.getByTestId('body-mark')).toHaveCount(2);

  await page.getByRole('slider', { name: 'Energy' }).press('End');
  await page.getByRole('slider', { name: 'Sleep', exact: true }).press('End');
  await page.getByRole('button', { name: 'Tired', exact: true }).click();
  await page.getByTestId('body-save').click();
  await expect(page).toHaveURL(/#\/$/);

  await page.goto('/#/journal');
  await expect(page.locator('[data-kind="body"]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('body page: the plus marks three places as one, the check opens one panel, one journal entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/body');

  await page.getByTestId('body-multi').click();
  for (const spot of ['front.chest', 'back.lower-back', 'front.belly-center']) await page.locator(`[data-spot="${spot}"]`).click();
  await expect(page.getByTestId('body-spot-panel')).toHaveCount(0);
  await expect(page.getByTestId('body-mark')).toHaveCount(3);

  await page.getByTestId('body-multi-done').click();
  await page.getByTestId('body-spot-panel').getByRole('button', { name: 'tightness', exact: true }).click();
  await page.getByLabel('Close', { exact: true }).click();
  await expect(page.getByTestId('body-mark').nth(2)).toContainText('tightness');
  await page.getByTestId('body-save').click();
  await expect(page).toHaveURL(/#\/$/);

  await page.goto('/#/journal');
  await expect(page.locator('[data-kind="body"]')).toHaveCount(1);
});
