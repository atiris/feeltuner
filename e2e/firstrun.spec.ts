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

const profileNames = (page: Page): Promise<{ kind: string; name: string; level: string }[]> =>
  page.evaluate(
    () =>
      new Promise((res) => {
        const open = indexedDB.open('feeltuner');
        open.onsuccess = () => {
          const all = open.result.transaction('profiles').objectStore('profiles').getAll();
          all.onsuccess = () => res(all.result.map((p: { kind: string; name: string; level: string }) => ({ kind: p.kind, name: p.name, level: p.level })));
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

test('one glass surface travels from the greeting to the dock and stays centred on resize', async ({ page }) => {
  await noModel(page);
  await page.goto('/');
  await expect(page.getByTestId('misty-continue')).toBeVisible({ timeout: 20000 });
  const glass = await page.getByTestId('misty').locator('canvas').elementHandle();
  await page.getByTestId('misty-continue').click();
  await expect(page.getByTestId('firstrun-name')).toBeVisible();
  expect(await glass.evaluate((el) => el.isConnected)).toBe(true);
  await page.getByTestId('firstrun-name').fill('Mira');
  await page.getByTestId('firstrun-name-confirm').click();
  await expect(page.locator('.dock .drop canvas')).toBeVisible();
  expect(await glass.evaluate((el) => !!el.closest('.dock'))).toBe(true);
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width: width + 140, height });
  await page.evaluate(() => new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))));
  const box = await glass.boundingBox();
  expect(Math.abs(box!.x + box!.width / 2 - (width + 140) / 2)).toBeLessThan(1);
});

test('an adult with a name renames the owner profile', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  // The drop beside the name confirms it with the keyboard still open.
  const name = welcome.getByTestId('firstrun-name');
  await name.fill('Mira');
  // The dialog can already be gone when click resolves. Observe focus at submission.
  const focus = await name.evaluateHandle((input) => {
    const state = { retained: false };
    input.closest('form')!.addEventListener('submit', () => {
      state.retained = document.activeElement === input;
    }, { once: true });
    return state;
  });
  await welcome.getByTestId('firstrun-name-confirm').click();
  expect(await focus.evaluate((state) => state.retained)).toBe(true);
  await expect(welcome).toBeHidden();
  await expect.poll(() => profileNames(page)).toEqual([{ kind: 'owner', name: 'Mira', level: 'full' }]);
  await expect(page.getByRole('heading', { level: 1, name: 'FeelTuner – How do you feel, Mira?' })).toBeVisible();
});

test('the who card restores from a backup file and the welcome closes', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  await expect(welcome.getByRole('button', { name: /^(Next|Back|Done)$/ })).toHaveCount(0);
  const data = { format: 'feeltuner-export', v: 3, profiles: [], entries: [] };
  await welcome.getByTestId('firstrun-restore-file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await welcome.getByTestId('import-run').click();
  await expect(welcome).toBeHidden();
});

test('the name is required and the vocabulary choice sets the owner level', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  await expect(welcome.getByTestId('firstrun-name-confirm')).toBeDisabled();
  await welcome.getByRole('button', { name: /Simple emotions/ }).click();
  await welcome.getByTestId('firstrun-name').fill('Tom');
  await welcome.getByTestId('firstrun-name').press('Enter');
  await expect(welcome).toBeHidden();
  await expect.poll(() => profileNames(page)).toEqual([{ kind: 'owner', name: 'Tom', level: 'core' }]);
});

test('Misty offers the local AI, "Not now" leaves it off', async ({ page }) => {
  await fakeBrowserModel(page);
  const welcome = await sendHome(page);
  await welcome.getByTestId('firstrun-name').fill('Mira');
  await welcome.getByTestId('firstrun-name-confirm').click();
  await expect(welcome.getByTestId('firstrun-ai-body')).toContainText('built in');
  const note = await welcome.locator('p.small').boundingBox();
  const yes = await welcome.getByTestId('firstrun-ai-yes').boundingBox();
  expect(note!.y + note!.height).toBeLessThanOrEqual(yes!.y);
  await welcome.getByTestId('firstrun-ai-no').click();
  await expect(welcome).toBeHidden();
  await expect(page.getByTestId('misty-notice')).toHaveCount(0);
});

test('the AI downloads after the welcome and Misty says it is ready', async ({ page }) => {
  await fakeBrowserModel(page);
  const welcome = await sendHome(page);
  await welcome.getByTestId('firstrun-name').fill('Mira');
  await welcome.getByTestId('firstrun-name-confirm').click();
  await welcome.getByTestId('firstrun-ai-yes').click();
  await expect(welcome).toBeHidden();
  await expect(page.getByTestId('misty-notice')).toContainText('ready');
});

test('first run on mobile settles Misty at the bottom centre, sets the simple vocabulary and stays closed afterwards', async ({ page }) => {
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
  await page.getByRole('option', { name: 'Slovenčina' }).first().click();
  await expect(page.getByTestId('misty-language-ask')).toHaveText('Môžeme sa rozprávať po slovensky?');
  await page.getByTestId('misty-language-change').click();
  await page.getByRole('option', { name: 'English' }).first().click();
  // Continue sends him to the bottom centre and the welcome goes on.
  await welcome.getByTestId('misty-continue').click();
  await expect(welcome).toHaveAttribute('data-step', 'who');
  await expect(misty).toHaveCSS('left', `${width / 2}px`);
  await welcome.getByRole('button', { name: /Simple emotions/ }).click();
  await welcome.getByTestId('firstrun-name').fill('Mira');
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
