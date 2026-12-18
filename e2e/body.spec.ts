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
  await expect(page.getByTestId('journal-body')).toHaveAttribute('aria-label', 'In the body: chest tightness');

  expect(errors).toEqual([]);
});

test('body page: two marks, energy and sleep, saved as a body record in the journal', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/#/body');
  await expect(page.getByTestId('body-page')).toBeVisible();
  const mark = async (spot: string, option: string): Promise<void> => {
    await page.locator(`[data-spot="${spot}"]`).click();
    await page.getByRole('option', { name: option, exact: true }).click();
    await page.getByTestId('choice-ring').click();
  };
  await mark('front.chest', 'tightness');
  await mark('back.lower-back', 'ache');
  await expect(page.getByTestId('body-mark')).toHaveCount(2);
  await page.getByRole('button', { name: /^Remove/ }).last().click();
  await expect(page.getByTestId('body-mark')).toHaveCount(1);
  await mark('back.lower-back', 'ache');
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
