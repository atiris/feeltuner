import { expect, gotoMe, openMe, test, type Page } from './fixtures';

async function openMenu(page: Page) {
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  return page.getByRole('dialog', { name: 'Menu' });
}

test('the menu has one Settings item, rates the day and locks a PIN profile', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  let drawer = await openMenu(page);
  await expect(drawer.getByRole('link', { name: 'Settings', exact: true })).toHaveCount(1);
  await expect(drawer.getByTestId('menu-lock')).toHaveCount(0);

  await drawer.getByRole('button', { name: 'Rate the day' }).click();
  await expect(page.getByRole('dialog', { name: 'New entry' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog', { name: 'New entry' })).toBeHidden();

  drawer = await openMenu(page);
  await drawer.getByRole('link', { name: 'Settings', exact: true }).click();
  await expect(page).toHaveURL(/#\/settings$/);

  await gotoMe(page);
  const setPin = page.getByRole('button', { name: 'Set a PIN' });
  await expect(async () => {
    await openMe(page);
    await expect(setPin).toBeVisible({ timeout: 500 });
  }).toPass();
  await setPin.click();
  for (const d of '12341234') await page.getByTestId('pin-pad').getByRole('button', { name: d, exact: true }).click();

  drawer = await openMenu(page);
  await drawer.getByTestId('menu-lock').click();
  await expect(page.getByTestId('pin-pad')).toBeVisible();
});
