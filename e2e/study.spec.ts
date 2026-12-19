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
