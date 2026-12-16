import { expect, test } from './fixtures';

test('way-out feeling appears after worry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addLocatorHandler(page.getByTestId('reward-moment'), (moment) => moment.click());
  await page.goto('/#/');
  const drops = page.getByTestId('home-drops');
  await drops.locator('button[data-concept="worry"]').click();
  await expect(page.getByTestId('body-after')).toBeVisible();
  await page.goto('/#/journal');
  await page.goto('/#/');
  await expect(drops.locator('button[data-concept="relief"]')).toBeVisible();
});
