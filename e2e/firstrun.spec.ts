import { expect, test, type Page } from '@playwright/test';

/** Misty arrives at once on a still screen; Continue on his hello card sends him home. */
async function sendHome(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const welcome = page.getByRole('dialog', { name: 'Welcome' });
  await expect(welcome.getByTestId('misty')).toBeVisible();
  await welcome.getByTestId('misty-continue').click();
  await expect(welcome).toHaveAttribute('data-step', 'who');
  return welcome;
}

const profileNames = (page: Page): Promise<{ kind: string; name: string }[]> =>
  page.evaluate(
    () =>
      new Promise((res) => {
        const open = indexedDB.open('feeltuner');
        open.onsuccess = () => {
          const all = open.result.transaction('profiles').objectStore('profiles').getAll();
          all.onsuccess = () => res(all.result.map((p: { kind: string; name: string }) => ({ kind: p.kind, name: p.name })));
        };
      }),
  );

/** A stand-in for the browser's built-in model, not downloaded yet. */
const fakeBrowserModel = (page: Page) =>
  page.addInitScript(() => {
    (window as unknown as { LanguageModel: unknown }).LanguageModel = {
      availability: async () => 'downloadable',
      create: async () => ({ prompt: async () => '', destroy: () => {} }),
    };
  });

/** A device that cannot run any model, whatever the test browser has: the AI question is skipped. */
const noModel = (page: Page) =>
  page.addInitScript(() => {
    (window as unknown as { LanguageModel: unknown }).LanguageModel = undefined;
    Object.defineProperty(navigator, 'gpu', { value: undefined });
  });

test('an adult with a name renames the owner profile', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  // The drop beside the name confirms it with the keyboard still open.
  await welcome.getByTestId('firstrun-name').fill('Mira');
  await welcome.getByTestId('firstrun-name-confirm').click();
  await expect(welcome.getByTestId('firstrun-name')).toBeFocused();
  await expect(welcome).toBeHidden();
  await expect.poll(() => profileNames(page)).toEqual([{ kind: 'owner', name: 'Mira' }]);
});

test('the who card restores from a backup file and the welcome closes', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  await expect(welcome.getByRole('button', { name: /^(Next|Back|Done)$/ })).toHaveCount(0);
  await welcome.getByTestId('firstrun-restore-file').click();
  const data = { format: 'feeltuner-export', v: 3, profiles: [], entries: [] };
  await welcome.getByTestId('import-file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await welcome.getByTestId('import-run').click();
  await expect(welcome).toBeHidden();
});

test('a child with a name gets their own profile and the owner stays an adult', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  await welcome.getByRole('button', { name: /Child/ }).click();
  await welcome.getByTestId('firstrun-name').fill('Tom');
  await welcome.getByTestId('firstrun-name').press('Enter');
  await expect(welcome).toBeHidden();
  await expect
    .poll(async () => (await profileNames(page)).map((p) => `${p.kind}:${p.name}`).sort())
    .toEqual(['child:Tom', 'owner:']);
});

test('Misty offers the local AI, "Not now" leaves it off', async ({ page }) => {
  await fakeBrowserModel(page);
  const welcome = await sendHome(page);
  await welcome.getByTestId('firstrun-name-confirm').click();
  await expect(welcome.getByTestId('firstrun-ai-body')).toContainText('built in');
  await welcome.getByTestId('firstrun-ai-no').click();
  await expect(welcome).toBeHidden();
  await expect(page.getByTestId('misty-notice')).toHaveCount(0);
});

test('the AI downloads after the welcome and Misty says it is ready', async ({ page }) => {
  await fakeBrowserModel(page);
  const welcome = await sendHome(page);
  await welcome.getByTestId('firstrun-name-confirm').click();
  await welcome.getByTestId('firstrun-ai-yes').click();
  await expect(welcome).toBeHidden();
  await expect(page.getByTestId('misty-notice')).toContainText('ready');
});

test('first run on mobile settles Misty at the bottom centre, sets kid mode and stays closed afterwards', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await noModel(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');
  const welcome = page.getByRole('dialog', { name: 'Welcome' });
  await expect(welcome).toBeVisible();
  // Misty introduces himself in the middle; no view and no dock run behind the welcome.
  const misty = welcome.getByTestId('misty');
  await expect(welcome.getByTestId('misty-bubble')).toContainText('I am Misty');
  await expect(page.getByTestId('home-city')).toHaveCount(0);
  await expect(page.locator('button.drop')).toHaveCount(0);
  // He asks the language first; the sheet changes it at once and the question follows.
  const { width, height } = page.viewportSize()!;
  await expect(misty).toHaveCSS('top', `${height / 2}px`);
  await expect(welcome.getByTestId('misty-language-ask')).toHaveText('Can we talk in English?');
  await welcome.getByTestId('misty-language-change').click();
  await page.getByRole('button', { name: 'Slovenčina' }).click();
  await expect(page.getByTestId('misty-language-ask')).toHaveText('Môžeme sa rozprávať po slovensky?');
  await page.getByTestId('misty-language-change').click();
  await page.getByRole('button', { name: 'English' }).click();
  // Continue sends him to the bottom centre and the welcome goes on.
  await welcome.getByTestId('misty-continue').click();
  await expect(welcome).toHaveAttribute('data-step', 'who');
  await expect(misty).toHaveCSS('left', `${width / 2}px`);
  await welcome.getByRole('button', { name: /Child/ }).click();
  await welcome.getByTestId('firstrun-name-confirm').click();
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
  await expect(page.getByRole('heading', { name: /How do you feel/ })).toBeVisible();
  await expect(welcome).toBeHidden();
  const box = await page.locator('button.drop').boundingBox();
  expect(box).not.toBeNull();
  expect(Math.abs(box!.x + box!.width / 2 - width / 2)).toBeLessThan(2);

  await page.goto('/#/me');
  await page.getByRole('button', { name: 'Show the welcome again' }).click();
  await expect(welcome).toBeVisible();
  await welcome.getByTestId('firstrun-skip').click();
  await expect(welcome).toBeHidden();
  expect(errors).toEqual([]);
});
