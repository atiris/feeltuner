import { expect, gotoSettings, test } from './fixtures';

test('home link and titles, last backup line, delete everything returns to the first run', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined }));

  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('calm');
  await page.locator('.tile[data-concept="calm"]').click();
  await expect(page.getByRole('status')).toContainText('Logged: Calm');

  await page.goto('/#/journal');
  await expect(page).toHaveTitle('Journal · FeelTuner');
  await expect(page.getByRole('heading', { level: 2, name: 'Journal' })).toBeFocused();
  await page.getByTestId('home-link').click();
  await expect(page).toHaveTitle('FeelTuner');
  await expect(page.getByTestId('home-link')).toHaveCount(0);

  await gotoSettings(page);
  await expect(page.getByTestId('data-last')).toContainText('No backup yet');
  await page.getByTestId('export-plain').click();
  await expect(page.getByTestId('data-message')).toContainText('ready');
  await expect(page.getByTestId('data-last')).toContainText('Last backup:');

  await page.getByTestId('wipe').click();
  await page.getByTestId('wipe-confirm').click();
  // The page reloads into the first run, which the fixture skips by itself.
  await page.waitForURL(/#\/?$/);
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
