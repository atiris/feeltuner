import { expect, test } from './fixtures';

test('the finder combines words and filter toggles on one sheet and acts on the drops above', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/#/');
  const filterBead = page.locator('[data-bead="filter"]');
  await filterBead.click();

  // The composer stays closed; the sheet shows the toggles and the field, the first toggle has the focus.
  await expect(filterBead).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);
  const sheet = page.locator('[data-finder]');
  await expect(sheet.locator('[data-group]')).toHaveCount(5);
  await expect(sheet.locator('[data-filter]')).toHaveCount(12);
  await expect(sheet.locator('[data-filter="pleasant"]')).toBeFocused();
  const found = page.getByTestId('finder-found');
  await expect(found.locator('[data-finder-drop]')).toHaveCount(12);
  await expect(sheet.locator('[data-role="finder-filter"]')).toHaveCount(0);

  // Toggles list the fitting feelings and name the filter in group order under the field.
  await sheet.getByRole('button', { name: 'With someone' }).click();
  await sheet.getByRole('button', { name: 'Unpleasant' }).click();
  await expect(sheet.locator('[data-role="finder-filter"]')).toHaveText('Filter: unpleasant · with someone');
  await expect(found.locator('[data-finder-drop="worry_for"]')).toBeVisible();
  await expect(found.locator('[data-finder-drop="joy"]')).toHaveCount(0);

  // The search bead moves the focus into the field and keeps the toggles; words narrow further, a word start is enough.
  await page.locator('[data-bead="search"]').click();
  const field = sheet.locator('[data-role="phrase"]');
  await expect(field).toBeFocused();
  await field.fill('afr');
  await expect(found.locator('[data-finder-drop="worry_for"]')).toBeVisible();
  await expect(found.locator('[data-finder-drop="fear"]')).toHaveCount(0);
  await sheet.locator('[data-role="finder-clear"]').click();
  await expect(found.locator('[data-finder-drop="fear"]')).toContainText('Threat and escape');

  // A found drop is marked on home with its path; the finder closes.
  await found.locator('[data-finder-drop="fear"]').click();
  await expect(page.locator('[data-testid="home-drops"] [data-marked]')).toHaveAttribute('data-concept', 'fear');
  await expect(page.locator('[data-finder]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
