import { expect, test } from './fixtures';

test('logging anger about kids offers the article, which opens; the library lists it', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addLocatorHandler(page.getByTestId('reward-moment'), (moment) => moment.click());

  await page.goto('/#/');
  await page.getByTestId('home-drops').locator('button[data-concept="anger"]').click();
  await page.getByTestId('home-drops').locator('button[data-marked]').click();
  await page.getByTestId('body-after').getByRole('button', { name: 'Skip' }).click();
  await page.getByTestId('area-after').locator('[data-area="kids"]').click();
  await page.getByTestId('area-after').getByRole('button', { name: 'Done' }).click();

  const offer = page.getByTestId('article-offer');
  await expect(offer).toContainText('Want to read about it?');
  await offer.getByTestId('article-offer-read').click();
  await expect(page).toHaveURL(/#\/articles\/kids-frustration$/);
  await expect(page.locator('[data-article="kids-frustration"]')).toBeVisible();

  await page.goto('/#/articles');
  await expect(page.getByRole('link', { name: /When kids push you to the edge/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('the library filters by a translated tag chip', async ({ page }) => {
  await page.goto('/#/articles');
  const chip = page.getByRole('radio', { name: 'Conflict' });
  await chip.click();
  await expect(chip).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByTestId('article-list').getByRole('link')).toHaveCount(1);
});

test('anger about the partner offers a communication scenario in what-now, its article opens', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addLocatorHandler(page.getByTestId('reward-moment'), (moment) => moment.click());

  await page.goto('/#/');
  await page.getByTestId('home-drops').locator('button[data-concept="anger"]').click();
  await page.getByTestId('home-drops').locator('button[data-marked]').click();
  await page.getByTestId('body-after').getByRole('button', { name: 'Skip' }).click();
  await page.getByTestId('area-after').locator('[data-area="partner"]').click();
  await page.getByTestId('area-after').getByRole('button', { name: 'Done' }).click();

  await page.goto('/#/journal');
  await page.locator('.row[data-entry]').first().click();
  await page.getByRole('button', { name: 'What now' }).click();
  const dialog = page.getByRole('dialog', { name: 'What now' });
  await dialog.getByRole('listitem').filter({ hasText: 'Speak about yourself' }).getByRole('button', { name: 'Try it' }).click();
  const link = dialog.getByTestId('support-article');
  await expect(link).toBeVisible();
  await link.click();
  await expect(page).toHaveURL(/#\/articles\/when-talk-gets-tense$/);
});
