import { expect, logFeeling, test } from './fixtures';

test('what now asks whether an exercise helped, once more later; the help center searches', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await logFeeling(page, 'hopelessness');
  await expect(page.getByRole('status')).toContainText('Logged');

  const openWhatNow = async () => {
    await page.goto('/#/journal');
    await page.locator('.row[data-entry]').first().click();
    await page.getByRole('button', { name: 'What now' }).click();
    return page.getByRole('dialog', { name: 'What now' });
  };

  let dialog = await openWhatNow();
  await expect(dialog.getByTestId('safety')).toBeVisible();
  await expect(dialog.getByTestId('reco-ask')).toHaveCount(0);
  const tries = dialog.getByTestId('support').getByRole('button', { name: 'Try it' });
  await tries.first().click();
  await expect(dialog.getByTestId('support-step')).not.toBeEmpty();
  const card = dialog.getByTestId('support-card');
  // "Did it help?" waits on the last step.
  await expect(card.getByRole('button', { name: 'Partly' })).toHaveCount(0);
  while (await card.getByRole('button', { name: 'Next' }).isVisible()) await card.getByRole('button', { name: 'Next' }).click();
  await card.getByRole('button', { name: 'Partly' }).click();
  await expect(card.getByRole('button', { name: 'Partly' })).toHaveAttribute('aria-pressed', 'true');
  await card.getByRole('button', { name: 'Done' }).click();

  await dialog.getByRole('tab', { name: 'For someone close' }).click();
  await expect(dialog.getByTestId('for-close')).not.toBeEmpty();
  await expect(dialog.getByTestId('support')).toBeVisible();
  await dialog.getByRole('tab', { name: 'For me' }).click();
  // A second exercise opened and left without an answer.
  await tries.nth(1).click();
  await expect(dialog.getByTestId('support-card')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();

  // The unanswered one is asked about once more, on this device, after a reload.
  await page.reload();
  dialog = await openWhatNow();
  const ask = dialog.getByTestId('reco-ask');
  await expect(ask).toBeVisible();
  await ask.getByRole('button', { name: 'Yes' }).click();
  await expect(ask).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close' }).click();
  dialog = await openWhatNow();
  await expect(dialog.getByTestId('support')).toBeVisible();
  await expect(dialog.getByTestId('reco-ask')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close' }).click();

  await page.goto('/#/help');
  await page.getByLabel('Search the help').fill('toxic');
  await page.getByTestId('help-results').getByRole('link').first().click();
  await expect(page.locator('article[data-topic="what_now"]')).toContainText('No toxic positivity');

  expect(errors).toEqual([]);
});
