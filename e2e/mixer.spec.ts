import { expect, gotoMe, test } from './fixtures';

test('the colour mixer: start over drops the earlier paints, the check keeps the last mix', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoMe(page);
  await expect(page.getByTestId('me-identity').getByRole('heading', { level: 3 })).toHaveText('About me');
  await page.getByTestId('me-hue').click();
  const mixer = page.getByTestId('colour-mixer');
  await expect(mixer).toBeVisible();
  await expect(page.getByTestId('mixer-reset')).toBeDisabled();

  await page.getByTestId('paint-red').click();
  await page.getByTestId('paint-blue').click();
  await expect(page.getByTestId('mixer-reset')).toBeEnabled();
  await page.getByTestId('mixer-reset').click();
  await expect(page.getByTestId('mixer-undo')).toBeDisabled();

  await page.getByTestId('paint-green').click();
  // Paints answer every tap, even quick ones in a row.
  for (let i = 0; i < 4; i++) await page.getByTestId('paint-white').click({ delay: 0 });
  for (let i = 0; i < 4; i++) await page.getByTestId('mixer-undo').click();
  await page.getByTestId('mixer-centre').click();
  await expect(mixer).toHaveCount(0);
  const hue = await page.getByTestId('me-hue').locator('.drop').evaluate((el) => Number(getComputedStyle(el).getPropertyValue('--hue')));
  // Green alone, not the red and blue mixed in before the reset.
  expect(hue).toBeGreaterThan(110);
  expect(hue).toBeLessThan(175);
  await page.goto('/#/');
  await expect(page.getByTestId('site-mark').locator('.profile-drop')).toHaveCSS('--hue', String(hue));
});
