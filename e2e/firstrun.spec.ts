import { expect, test, type Page } from '@playwright/test';

/** Misty arrives at once on a still screen; Continue on his hello card sends him home and the wizard asks how to start. */
async function sendHome(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const welcome = page.getByRole('dialog', { name: 'Welcome' });
  await expect(welcome.getByTestId('misty')).toBeVisible();
  await welcome.getByTestId('misty-continue').click();
  await expect(welcome).toHaveAttribute('data-step', 'start');
  return welcome;
}

/** Step 2 "Create a new profile", then step 3 with the name entered: the wizard stands at the vocabulary. */
async function startNew(page: Page, name: string) {
  const welcome = await sendHome(page);
  await welcome.getByTestId('firstrun-new').click();
  await welcome.getByTestId('firstrun-name').fill(name);
  await welcome.getByTestId('firstrun-name-confirm').click();
  await expect(welcome).toHaveAttribute('data-step', 'vocab');
  return welcome;
}

const profileNames = (page: Page): Promise<{ kind: string; name: string; mode: string }[]> =>
  page.evaluate(
    () =>
      new Promise((res) => {
        const open = indexedDB.open('feeltuner');
        open.onsuccess = () => {
          const all = open.result.transaction('profiles').objectStore('profiles').getAll();
          all.onsuccess = () => res(all.result.map((p: { kind: string; name: string; mode: string }) => ({ kind: p.kind, name: p.name, mode: p.mode })));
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

/** The account portal, faked: it sends the person back to the return address with the given query. */
const fakePortal = (page: Page, query: string) =>
  page.route('https://account.feeltuner.com/**', (route) => {
    const back = new URL(route.request().url()).searchParams.get('return');
    return route.fulfill({ status: 302, headers: { location: `${back}?${query}` } });
  });

test('sign-up leaves for the portal and its return resumes the welcome at the sign-in', async ({ page }) => {
  await noModel(page);
  await fakePortal(page, 'registered=mira');
  const welcome = await startNew(page, 'Mira');
  await welcome.getByTestId('firstrun-continue').click();
  await expect(welcome).toHaveAttribute('data-step', 'account');
  await expect(welcome.locator('[data-role=misty-says]')).toHaveCount(0);
  await welcome.getByTestId('firstrun-register').click();
  await expect(welcome).toHaveAttribute('data-step', 'signin');
  await expect(page).not.toHaveURL(/registered/);
  await expect(welcome.getByTestId('firstrun-signin-name')).toHaveValue('mira');
  await welcome.getByTestId('firstrun-back').click();
  await expect(welcome).toHaveAttribute('data-step', 'account');
  await welcome.getByTestId('firstrun-local').click();
  await welcome.getByTestId('firstrun-begin').click();
  await expect(welcome).toBeHidden();
  await expect.poll(() => profileNames(page)).toEqual([{ kind: 'owner', name: 'Mira', mode: 'complex' }]);
});

test('a sign-up that made no account offers it again or local mode', async ({ page }) => {
  await noModel(page);
  await fakePortal(page, 'registration=cancelled');
  const welcome = await startNew(page, 'Mira');
  await welcome.getByTestId('firstrun-continue').click();
  await welcome.getByTestId('firstrun-register').click();
  await expect(welcome).toHaveAttribute('data-step', 'failed');
  await expect(welcome).toContainText('Mira');
  await welcome.getByTestId('firstrun-local').click();
  await welcome.getByTestId('firstrun-begin').click();
  await expect(welcome).toBeHidden();
  await expect.poll(() => profileNames(page)).toEqual([{ kind: 'owner', name: 'Mira', mode: 'complex' }]);
});

test('Back returns to the language question and Yes works again', async ({ page }) => {
  const welcome = await sendHome(page);
  await expect(welcome.locator('[data-role=misty-says]')).toHaveCount(0);
  await welcome.getByTestId('firstrun-back').click();
  await expect(welcome.getByTestId('misty-language-ask')).toBeVisible();
  await expect(welcome.getByTestId('misty-language-change')).toBeVisible();
  await welcome.getByTestId('misty-continue').click();
  await expect(welcome.getByTestId('firstrun-restore')).toBeVisible();
});

test('one glass surface travels from the greeting to the dock and stays centred on resize', async ({ page }) => {
  await noModel(page);
  await page.goto('/');
  await expect(page.getByTestId('misty-continue')).toBeVisible({ timeout: 20000 });
  const glass = await page.getByTestId('misty').locator('canvas').elementHandle();
  await page.getByTestId('misty-continue').click();
  await page.getByTestId('firstrun-new').click();
  await expect(page.getByTestId('firstrun-name')).toBeVisible();
  expect(await glass.evaluate((el) => el.isConnected)).toBe(true);
  await page.getByTestId('firstrun-name').fill('Mira');
  await page.getByTestId('firstrun-name-confirm').click();
  await page.getByTestId('firstrun-continue').click();
  await page.getByTestId('firstrun-local').click();
  await page.getByTestId('firstrun-begin').click();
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
  const welcome = await startNew(page, 'Mira');
  await expect(welcome.locator('[data-role=misty-says]')).toHaveCount(0);
  await welcome.getByTestId('firstrun-continue').click();
  await welcome.getByTestId('firstrun-local').click();
  // The tour comes last: the app's places with their icons; Misty comments nowhere in the welcome.
  await expect(welcome).toHaveAttribute('data-step', 'tour');
  await expect(welcome.locator('.adds li')).toHaveCount(7);
  await expect(welcome.locator('[data-role=misty-says]')).toHaveCount(0);
  await welcome.getByTestId('firstrun-back').click();
  await expect(welcome).toHaveAttribute('data-step', 'account');
  await welcome.getByTestId('firstrun-local').click();
  await welcome.getByTestId('firstrun-begin').click();
  await expect(welcome).toBeHidden();
  await expect.poll(() => profileNames(page)).toEqual([{ kind: 'owner', name: 'Mira', mode: 'complex' }]);
  await expect(page.getByRole('heading', { level: 1, name: 'FeelTuner – How do you feel, Mira?' })).toBeVisible();
});

test('the who card restores from a backup file and the welcome closes', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  await welcome.getByTestId('firstrun-restore').click();
  await expect(welcome.getByTestId('relay-backup-name')).toBeVisible();
  await expect(welcome.getByTestId('relay-backup-password')).toBeVisible();
  await expect(welcome.getByTestId('firstrun-name')).toHaveCount(0);
  const data = { format: 'feeltuner-export', v: 3, profiles: [], entries: [] };
  await welcome.getByTestId('firstrun-restore-file').setInputFiles({ name: 'b.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await welcome.getByTestId('import-run').click();
  await expect(welcome).toBeHidden();
});

test('the name is required, Back keeps it and the vocabulary choice sets the owner mode', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  await expect(welcome.getByTestId('firstrun-new')).toHaveAttribute('aria-pressed', 'true');
  await expect(welcome.getByTestId('firstrun-name-confirm')).toBeDisabled();
  await welcome.getByTestId('firstrun-name').fill('Tom');
  await welcome.getByTestId('firstrun-name').press('Enter');
  await expect(welcome).toHaveAttribute('data-step', 'vocab');
  await welcome.getByTestId('firstrun-back').click();
  await expect(welcome.getByTestId('firstrun-name')).toHaveValue('Tom');
  await welcome.getByTestId('firstrun-name').press('Enter');
  await welcome.getByRole('button', { name: /Simple emotions/ }).click();
  await welcome.getByTestId('firstrun-continue').click();
  await welcome.getByTestId('firstrun-local').click();
  await welcome.getByTestId('firstrun-begin').click();
  await expect(welcome).toBeHidden();
  await expect.poll(() => profileNames(page)).toEqual([{ kind: 'owner', name: 'Tom', mode: 'simple' }]);
});

test('Misty offers the local AI, "Not now" leaves it off', async ({ page }) => {
  await fakeBrowserModel(page);
  const welcome = await startNew(page, 'Mira');
  await welcome.getByTestId('firstrun-continue').click();
  await expect(welcome.getByTestId('firstrun-ai-body')).toContainText('built in');
  await welcome.getByRole('switch').click();
  await welcome.getByTestId('firstrun-continue').click();
  await welcome.getByTestId('firstrun-local').click();
  await welcome.getByTestId('firstrun-begin').click();
  await expect(welcome).toBeHidden();
  await expect(page.getByTestId('misty-notice')).toHaveCount(0);
});

test('the AI downloads after the welcome and Misty says it is ready', async ({ page }) => {
  await fakeBrowserModel(page);
  const welcome = await startNew(page, 'Mira');
  await welcome.getByTestId('firstrun-continue').click();
  await welcome.getByTestId('firstrun-continue').click();
  await welcome.getByTestId('firstrun-local').click();
  await welcome.getByTestId('firstrun-begin').click();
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
  await expect(welcome).toHaveAttribute('data-step', 'start');
  await expect(misty).toHaveCSS('left', `${width / 2}px`);
  await welcome.getByTestId('firstrun-new').click();
  await welcome.getByTestId('firstrun-name').fill('Mira');
  await welcome.getByTestId('firstrun-name-confirm').click();
  await welcome.getByRole('button', { name: /Simple emotions/ }).click();
  await welcome.getByTestId('firstrun-continue').click();
  await welcome.getByTestId('firstrun-local').click();
  await welcome.getByTestId('firstrun-begin').click();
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
