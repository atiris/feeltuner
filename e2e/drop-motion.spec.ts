import { expect, test } from './fixtures';

test('mixed drops lean and uneasy drops change direction until motion is reduced', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#/');
  const home = page.getByTestId('home-drops');
  const mixed = home.locator('.mo-in_between .dot');
  const uneasy = home.locator('.mo-out_of_sorts');
  await expect(mixed).toHaveCSS('animation-name', /hesitate/);
  await expect(uneasy).toHaveCSS('animation-name', 'mo-fidget');
  const direction = () => uneasy.evaluate(el => getComputedStyle(el).getPropertyValue('--shift'));
  const first = await direction();
  expect(first).toBeTruthy();
  await expect.poll(direction).not.toBe(first);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(home.locator('.dot').first()).toHaveCSS('animation-name', 'none');
});
