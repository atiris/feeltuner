import { expect, test } from './fixtures';

test('the filter and the search live at the bottom and act on the drops above', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/#/');
  const filterBead = page.locator('[data-bead="filter"]');
  await filterBead.click();

  // The composer stays closed; the sheet and the drops show, the bead is pressed.
  await expect(filterBead).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);
  const sheet = page.locator('[data-finder="filter"]');
  await expect(sheet).toBeVisible();
  const drops = page.getByTestId('finder-drops');
  await expect(drops.locator('[data-finder-drop]')).toHaveCount(12);

  // The chips of a group sit on one band; the tone group carries the "several feelings" hint.
  await expect(sheet.locator('[data-group]')).toHaveCount(5);
  await expect(sheet.locator('[data-group="tone"] [data-filter]')).toHaveCount(3);
  await expect(sheet).toContainText('Name one first');

  // "Pleasant" fades sadness and keeps joy; the count line follows.
  await sheet.locator('[data-filter="pleasant"]').click();
  await expect(drops.locator('[data-finder-drop="sadness"]')).toHaveAttribute('data-fits', 'false');
  await expect(drops.locator('[data-finder-drop="joy"]')).toHaveAttribute('data-fits', 'true');
  await expect(sheet.locator('[data-role="finder-count"]')).toContainText('of 12 feelings fit');
  // Surprise is pleasant and unpleasant at once, so "Ambiguous" keeps it and drops joy.
  await expect(drops.locator('[data-finder-drop="surprise"]')).toHaveAttribute('data-fits', 'true');
  await sheet.locator('[data-filter="pleasant"]').click();
  await sheet.locator('[data-filter="ambiguous"]').click();
  await expect(drops.locator('[data-finder-drop="surprise"]')).toHaveAttribute('data-fits', 'true');
  await expect(drops.locator('[data-finder-drop="joy"]')).toHaveAttribute('data-fits', 'false');
  await sheet.locator('[data-filter="ambiguous"]').click();
  await sheet.locator('[data-filter="pleasant"]').click();
  await sheet.locator('[data-role="finder-clear"]').click();
  await expect(drops.locator('[data-fits="false"]')).toHaveCount(0);
  await expect(drops.locator('[data-finder-drop]')).toHaveCount(12);

  // A tapped matching drop is marked on home in place; the finder closes.
  await sheet.locator('[data-filter="pleasant"]').click();
  await drops.locator('[data-finder-drop="joy"]').click();
  await expect(page.locator('[data-testid="home-drops"] [data-marked]')).toHaveAttribute('data-concept', 'joy');
  await expect(page.locator('[data-finder]')).toHaveCount(0);

  // The search: a phrase shows the matching drop with its family name under the label.
  await page.goto('/#/');
  await page.locator('[data-bead="search"]').click();
  await page.locator('[data-finder="search"] [data-role="phrase"]').fill('afraid');
  const found = page.getByTestId('finder-found');
  await expect(found.locator('[data-finder-drop="fear"]')).toBeVisible();
  await expect(found.locator('[data-finder-drop="fear"]')).toContainText('Threat and escape');

  // A found drop is marked on home with its path; the bead closes the finder.
  await found.locator('[data-finder-drop="fear"]').click();
  await expect(page.locator('[data-testid="home-drops"] [data-marked]')).toHaveAttribute('data-concept', 'fear');
  await expect(page.locator('[data-finder]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
