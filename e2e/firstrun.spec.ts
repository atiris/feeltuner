import { expect, test } from '@playwright/test';

test('first run on mobile sets the left hand and kid mode and stays closed afterwards', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');
  const welcome = page.getByRole('dialog', { name: 'Welcome' });
  await expect(welcome).toBeVisible();
  await welcome.getByRole('button', { name: 'Slovak' }).click();
  await expect(page.getByRole('dialog', { name: 'Vitaj' })).toBeVisible();
  await page.getByRole('button', { name: 'Angličtina' }).click();
  await welcome.getByRole('button', { name: 'Next' }).click();
  await welcome.getByRole('button', { name: 'Drop on the left' }).click();
  await expect(welcome.getByTestId('side')).toHaveText('Drop on the left');
  await welcome.getByRole('button', { name: 'Next' }).click();
  await welcome.getByRole('button', { name: /A kid/ }).click();
  await welcome.getByRole('button', { name: 'Next' }).click();
  await expect(welcome.getByTestId('story')).toContainText('little drop');
  await welcome.getByRole('button', { name: 'Next' }).click();
  await welcome.getByRole('button', { name: 'Next' }).click();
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
