import { expect, test } from './fixtures';

test('mixed drops lean and uneasy drops change direction until motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#/');
  const home = page.getByTestId('home-drops');
  const mixed = home.locator('.mo-in_between .dot');
  const uneasy = home.locator('.mo-out_of_sorts');
  await expect(mixed).toHaveCSS('transition-property', /border-radius/);
  await expect(uneasy).toHaveCSS('transition-property', /translate/);
  await Promise.all([mixed, uneasy].map(async (drop) => {
    const pose = () => drop.evaluate(el => getComputedStyle(el).getPropertyValue('--pose'));
    await expect.poll(pose).toBeTruthy();
    const first = await pose();
    await expect.poll(pose, { timeout: 12000 }).not.toBe(first);
  }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(home.locator('.dot').first()).toHaveCSS('animation-name', 'none');
  await expect(home.locator('.mo-in_between, .mo-out_of_sorts')).toHaveCount(0);
});
