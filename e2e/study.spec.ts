import { expect, test } from './fixtures';

test('the study opens from its bead, filters its topic drops, opens one and goes back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Study', exact: true }).click();
  await expect(page).toHaveURL(/#\/help$/);

  const toc = page.getByTestId('help-toc');
  const all = await toc.getByRole('button').count();
  expect(all).toBeGreaterThan(4);
  await expect(toc.getByRole('button').first()).toContainText('How to use FeelTuner');

  await page.getByLabel('Search the study').fill('toxic');
  await expect(toc.getByRole('button')).toHaveCount(1);
  await toc.getByRole('button').click();
  await expect(page.locator('article[data-topic="what_now"]')).toContainText('No toxic positivity');

  await page.getByRole('link', { name: 'All topics' }).click();
  await page.getByLabel('Search the study').fill('');
  await expect(page.getByTestId('help-toc').getByRole('button')).toHaveCount(all);

  await page.getByLabel('Search the study').fill('qqqqzzzz');
  await expect(page.getByTestId('help-toc')).toHaveCount(0);
  await expect(page.getByText('Nothing found')).toBeVisible();
});

test('the header help bead explains the screen in view and leads to its study topic', async ({ page }) => {
  await page.goto('/#/journal/city');
  const bead = page.getByTestId('screen-help');
  await bead.click();
  const sheet = page.getByRole('dialog', { name: 'Your city' });
  await expect(sheet).toContainText('Tap a district');
  await sheet.getByRole('link', { name: 'Your city' }).click();
  await expect(page).toHaveURL(/#\/help\/city$/);
  await expect(page.getByRole('dialog')).toHaveCount(0);

  // A screen without its own help gets the general one; no small help marks remain.
  await page.goto('/#/park');
  await bead.click();
  await expect(page.getByRole('dialog', { name: 'How to use FeelTuner' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.goto('/#/journal/stats');
  await expect(page.locator('a[href^="#/help/"]')).toHaveCount(0);
});
