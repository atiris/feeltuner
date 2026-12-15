import { expect, test } from './fixtures';

test('what now from the journal remembers what helped; the help center searches', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('hopeless');
  await page.locator('.tile[data-concept="hopelessness"]').click();
  await expect(page.getByRole('status')).toContainText('Logged');

  await page.goto('/#/journal');
  await page.locator('.row[data-entry]').first().click();
  await page.getByRole('button', { name: 'What now' }).click();
  const dialog = page.getByRole('dialog', { name: 'What now' });
  await expect(dialog.getByTestId('safety')).toBeVisible();
  await dialog.locator('.step').first().getByRole('button', { name: 'It helped' }).click();
  await dialog.getByTestId('support').getByRole('button', { name: 'Try it' }).first().click();
  await expect(dialog.getByTestId('support-step')).not.toBeEmpty();
  await dialog.getByRole('button', { name: 'Next' }).click();
  await expect(dialog.getByText('Step 2 / 3')).toBeVisible();
  await dialog.getByRole('tab', { name: 'For someone close' }).click();
  await expect(dialog.getByTestId('for-close')).not.toBeEmpty();
  await expect(dialog.getByTestId('support')).toBeVisible();
  await dialog.getByRole('tab', { name: 'For me' }).click();
  await expect(dialog.getByTestId('usual')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();

  // The tap is stored on the entry: it is still there after a reload.
  await page.reload();
  await page.locator('.row[data-entry]').first().click();
  await page.getByRole('button', { name: 'What now' }).click();
  await expect(page.getByTestId('usual')).toBeVisible();

  await page.goto('/#/help');
  await page.getByLabel('Search the help').fill('toxic');
  await page.getByTestId('help-results').getByRole('link').first().click();
  await expect(page.locator('article[data-topic="what_now"]')).toContainText('No toxic positivity');

  expect(errors).toEqual([]);
});
