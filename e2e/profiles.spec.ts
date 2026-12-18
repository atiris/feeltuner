import { addChild, expect, gotoMe, gotoSettings, logFeeling, switchTo, test, type Page } from './fixtures';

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

  // Add a child; my profile lists them, and their sheet logs a feeling for them.
  await addChild(page, 'Mia');
  await gotoMe(page);
  // My name takes only a name no other profile has.
  await page.getByTestId('me-name').fill('mia');
  await expect(page.getByTestId('me-name-taken')).toBeVisible();
  await expect(page.getByTestId('me-name-confirm')).toBeDisabled();
  await page.getByTestId('me-name').fill('Jo');
  await page.getByTestId('me-name-confirm').click();
  await expect(page.getByTestId('me-name-confirm')).toBeDisabled();
  await page.getByTestId('me-household').getByRole('button', { name: 'Edit: Mia' }).click();
  await page.getByTestId('person-sheet').getByRole('button', { name: 'Log for Mia' }).click();
  await page.locator('[data-testid="kid-log"] button.pick').first().click();
  await page.locator('[data-testid="kid-log"] [data-marked]').click();
  await expect(page.getByRole('status')).toContainText('Saved for Mia');
  await page.getByTestId('body-after').getByRole('button', { name: 'Skip' }).click();
  await page.getByTestId('area-after').getByRole('button', { name: 'Skip' }).click();

  // The child sees the entry, marked as logged by a parent, in their own journal only.
  await switchTo(page, false);
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
  await page.locator('.row[data-entry]').first().click();
  await expect(page.getByTestId('logged-by')).toBeVisible();
  await page.keyboard.press('Escape');

  // Back to the owner, who starts guest mode from the chooser, never from the profile settings.
  await switchTo(page, true);
  await gotoMe(page);
  await expect(page.getByRole('button', { name: 'Start guest mode' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Change profile' })).toHaveCount(0);
  await page.goto('/#/profiles');
  await page.getByTestId('chooser-guest').click();

  // The sheet warns first: no profile is locked, so it offers a PIN for this one and names Mia.
  const sheet = page.getByTestId('guest-start');
  await expect(sheet.getByTestId('guest-warn')).toContainText('safe only when the other profiles are locked');
  await expect(sheet.getByTestId('guest-others-open')).toHaveText('Several profiles are not locked: yours and Mia.');
  await sheet.getByTestId('guest-add-pin').click();
  await pin(page, '1234');
  await pin(page, '1234');
  await expect(sheet.getByTestId('guest-own-open')).toHaveCount(0);
  await expect(sheet.getByTestId('guest-others-open')).toHaveText('Still without a PIN: Mia.');
  await sheet.getByTestId('guest-start-now').click();
  await expect(page.getByTestId('guest-banner')).toBeVisible();

  // The guest sees only the demo entries; the owner's entry and the child's are not there.
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(7);

  // Leaving is a normal switch: a wrong PIN keeps the guest in; the right one leaves and the guest's data is gone.
  await page.goto('/#/me');
  await expect(page.getByTestId('guest-exit')).toBeVisible();
  await expect(page.getByTestId('me-identity')).toHaveCount(0);
  await page.goto('/#/profiles');
  await page.getByTestId('profile-chooser').locator('[data-profile="default"]').click();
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
  await addChild(page, 'Mia');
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

test('adding a person asks adult or child and a free name, opens their home, and leaves my mode alone', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/profiles');
  await page.getByTestId('chooser-add').click();
  const add = page.getByTestId('add-person');
  await add.getByRole('button', { name: /^Child/ }).click();
  await add.getByTestId('firstrun-name').fill('Mia');
  await add.getByTestId('firstrun-name-confirm').click();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByTestId('home-who-me')).toHaveText('Mia');

  // Back to me: still adult, so the chooser offers adding people; a taken name cannot be confirmed.
  await page.getByTestId('home-who-me').click();
  await page.locator('[data-testid="profile-switcher"] [data-profile="default"]').click();
  await expect(page.getByTestId('home-who-me')).toHaveText('Me');
  await page.goto('/#/profiles');
  await page.getByTestId('chooser-add').click();
  await add.getByTestId('firstrun-name').fill('mia');
  await expect(add.getByTestId('add-person-taken')).toBeVisible();
  await expect(add.getByTestId('firstrun-name-confirm')).toBeDisabled();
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
