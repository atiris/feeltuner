import { expect, gotoMe, gotoSettings, logFeeling, openMe, test, type Page } from './fixtures';

async function pin(page: Page, digits: string): Promise<void> {
  for (const d of digits) await page.getByTestId('pin-pad').getByRole('button', { name: d, exact: true }).click();
}

test('parent logs for a child; guest mode keeps the owner journal out and wipes on exit', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // The owner has one entry of their own.
  await logFeeling(page, 'calm');
  await expect(page.getByRole('status')).toContainText('Logged: Calm');

  // Settings: add a child and log a feeling for them.
  await gotoMe(page);
  await page.getByTestId('profiles').getByLabel('Name').fill('Mia');
  await page.getByRole('button', { name: 'Add child' }).click();
  await page.getByRole('button', { name: 'Log for Mia' }).click();
  await page.locator('[data-testid="kid-log"] button.pick').first().click();
  await page.locator('[data-testid="kid-log"] [data-marked]').click();
  await expect(page.getByRole('status')).toContainText('Saved for Mia');
  await page.getByTestId('body-after').getByRole('button', { name: 'Skip' }).click();
  await page.getByTestId('area-after').getByRole('button', { name: 'Skip' }).click();

  // The child sees the entry, marked as logged by a parent, in their own journal only.
  await page.getByRole('button', { name: 'Switch profile' }).click();
  await page.locator('[data-testid="profile-switcher"] [data-profile]:not([data-profile="default"])').click();
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
  await page.locator('.row[data-entry]').first().click();
  await expect(page.getByTestId('logged-by')).toBeVisible();
  await page.keyboard.press('Escape');

  // Back to the owner, who sets a PIN and starts guest mode.
  await gotoMe(page);
  await page.getByRole('button', { name: 'Switch profile' }).click();
  await page.locator('[data-testid="profile-switcher"] [data-profile="default"]').click();
  // The view is rebuilt for the new profile; open its sections once it is.
  const setPin = page.locator('[data-profile="default"]').getByRole('button', { name: 'Set a PIN' });
  await expect(async () => {
    await openMe(page);
    await expect(setPin).toBeVisible({ timeout: 500 });
  }).toPass();
  await setPin.click();
  await pin(page, '1234');
  await pin(page, '1234');
  // Guest mode starts from the profile chooser only, never from the profile settings.
  await expect(page.getByRole('button', { name: 'Start guest mode' })).toHaveCount(0);
  await page.goto('/#/profiles');
  await page.getByTestId('chooser-guest').click();
  await expect(page.getByTestId('guest-banner')).toBeVisible();

  // The guest sees only the demo entries; the owner's entry and the child's are not there.
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(7);

  // A wrong PIN keeps the guest in; the right one leaves and the guest's data is gone.
  await gotoMe(page);
  await expect(page.getByTestId('profiles')).toHaveCount(0);
  await page.getByRole('button', { name: 'Leave guest mode' }).click();
  await pin(page, '9999');
  await expect(page.getByTestId('pin-pad')).toContainText('Not this one.');
  await pin(page, '1234');
  await expect(page.getByTestId('guest-banner')).toHaveCount(0);
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);

  expect(errors).toEqual([]);
});

test('a parent logs for a child from home in two taps and sees who is in use', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoMe(page);
  await page.getByTestId('profiles').getByLabel('Name').fill('Mia');
  await page.getByRole('button', { name: 'Add child' }).click();

  await page.goto('/#/');
  await expect(page.getByTestId('home-who-me')).toHaveText('Me');
  await page.getByTestId('home-kid').click();
  await page.locator('[data-testid="kid-log"] button.pick').first().click();
  await page.locator('[data-testid="kid-log"] [data-marked]').click();
  await expect(page.getByRole('status')).toContainText('Saved for Mia');
  await page.getByTestId('body-after').getByRole('button', { name: 'Skip' }).click();
  await page.getByTestId('area-after').getByRole('button', { name: 'Skip' }).click();

  // The parent reads what to do for the child's feeling: only the "someone close" view.
  await page.getByTestId('home-kid-now').getByRole('button').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByTestId('for-close')).not.toBeEmpty();
  await expect(dialog.getByRole('tab')).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Close' }).click();

  // In the child's own profile what-now, the city and the settings speak a child's words.
  await page.getByTestId('home-who-me').click();
  await page.locator('[data-testid="profile-switcher"] [data-profile]:not([data-profile="default"])').click();
  await expect(page.getByTestId('home-who-me')).toHaveText('Mia');
  await page.goto('/#/journal/city');
  await expect(page.getByTestId('city-story')).toContainText('This week your feelings walked through');
  await gotoSettings(page);
  await expect(page.getByTestId('ai-settings')).toHaveCount(0);
});

test('the chooser page switches to a child, back, and sets the other mode', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoMe(page);
  await page.getByTestId('profiles').getByLabel('Name').fill('Mia');
  await page.getByRole('button', { name: 'Add child' }).click();

  await page.goto('/#/profiles');
  const mode = page.getByTestId('chooser-mode').getByRole('radio');
  await mode.nth(1).click();
  await expect(mode.nth(1)).toHaveAttribute('aria-checked', 'true');
  await mode.nth(0).click();
  await page.getByTestId('profile-chooser').locator('[data-profile]').filter({ hasText: 'Mia' }).click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByTestId('home-who-me')).toHaveText('Mia');
});

test('settings picks the mode from radio chips', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await gotoMe(page);
  const mode = page.getByTestId('profile-mode').getByRole('radio');
  await expect(mode.nth(0)).toHaveAttribute('aria-checked', 'true');
  await mode.nth(1).click();
  await expect(mode.nth(1)).toHaveAttribute('aria-checked', 'true');
  await expect(mode.nth(0)).toHaveAttribute('aria-checked', 'false');
});
