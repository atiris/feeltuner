import { expect, test } from '@playwright/test';

test('first run on mobile sets the left hand and kid mode and stays closed afterwards', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');
  const welcome = page.getByRole('dialog', { name: 'Welcome' });
  await expect(welcome).toBeVisible();
  // The welcome floats on its own pond: no view and no dock run behind it.
  await expect(welcome.getByTestId('firstrun-pond')).toBeVisible();
  await expect(page.getByTestId('home-pond')).toHaveCount(0);
  await expect(page.locator('button.drop')).toHaveCount(0);
  await welcome.getByRole('button', { name: 'Drop on the left' }).click();
  await expect(welcome.getByTestId('side')).toHaveText('Drop on the left');
  await welcome.getByRole('button', { name: 'Next' }).click();
  await welcome.getByRole('button', { name: /A kid/ }).click();
  await welcome.getByRole('button', { name: 'Next' }).click();
  await expect(welcome.getByTestId('firstrun-drop')).toBeVisible();
  await welcome.getByRole('button', { name: 'Let us begin' }).click();
  await expect(welcome).toBeHidden();

  // The flag is written in the background; a reload before that would show the welcome again.
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          new Promise((res) => {
            const open = indexedDB.open('feeltuner');
            open.onsuccess = () => {
              const get = open.result.transaction('settings').objectStore('settings').get('firstRunDone');
              get.onsuccess = () => res(get.result?.value ?? null);
            };
          }),
      ),
    )
    .toBe(true);

  await page.reload();
  await expect(page.getByRole('heading', { name: 'Home' })).toBeVisible();
  await expect(welcome).toBeHidden();
  const box = await page.locator('button.drop').boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x + box!.width / 2).toBeLessThan(200);

  await page.goto('/#/settings');
  await page.getByRole('button', { name: 'Show the welcome again' }).click();
  await expect(welcome).toBeVisible();
  await welcome.getByTestId('firstrun-skip').click();
  await expect(welcome).toBeHidden();
  expect(errors).toEqual([]);
});
