import { expect, test, type Page } from '@playwright/test';

/** Misty arrives at once on a still screen; the keys settle him in his left corner. */
async function sendHome(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const welcome = page.getByRole('dialog', { name: 'Welcome' });
  await expect(welcome.getByTestId('misty')).toBeVisible();
  await welcome.getByTestId('misty').focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('Enter');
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
  await welcome.getByTestId('firstrun-name').fill('Mira');
  await welcome.getByRole('button', { name: 'Next' }).click();
  await welcome.getByTestId('firstrun-drop').click();
  await expect(welcome).toBeHidden();
  await expect.poll(() => profileNames(page)).toEqual([{ kind: 'owner', name: 'Mira' }]);
});

test('a child with a name gets their own profile and the owner stays an adult', async ({ page }) => {
  await noModel(page);
  const welcome = await sendHome(page);
  await welcome.getByRole('button', { name: /A kid/ }).click();
  await welcome.getByTestId('firstrun-name').fill('Tom');
  await welcome.getByRole('button', { name: 'Next' }).click();
  await welcome.getByTestId('firstrun-drop').click();
  await expect(welcome).toBeHidden();
  await expect
    .poll(async () => (await profileNames(page)).map((p) => `${p.kind}:${p.name}`).sort())
    .toEqual(['child:Tom', 'owner:']);
});

test('Misty offers the local AI, "Not now" leaves it off', async ({ page }) => {
  await fakeBrowserModel(page);
  const welcome = await sendHome(page);
  await welcome.getByRole('button', { name: 'Next' }).click();
  await welcome.getByTestId('firstrun-drop').click();
  await expect(welcome.getByTestId('firstrun-ai-body')).toContainText('nothing to download');
  await welcome.getByTestId('firstrun-ai-no').click();
  await expect(welcome).toBeHidden();
  await expect(page.getByTestId('misty-notice')).toHaveCount(0);
});

test('the AI downloads after the welcome and Misty says it is ready', async ({ page }) => {
  await fakeBrowserModel(page);
  const welcome = await sendHome(page);
  await welcome.getByRole('button', { name: 'Next' }).click();
  await welcome.getByTestId('firstrun-drop').click();
  await welcome.getByTestId('firstrun-ai-yes').click();
  await expect(welcome).toBeHidden();
  await expect(page.getByTestId('misty-notice')).toContainText('ready');
});

test('first run on mobile sets the left hand and kid mode and stays closed afterwards', async ({ page }) => {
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
  await expect(page.getByTestId('home-pond')).toHaveCount(0);
  await expect(page.locator('button.drop')).toHaveCount(0);
  const dragTo = async (x: number, y: number): Promise<void> => {
    const b = (await misty.boundingBox())!;
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
    await page.mouse.down();
    await page.mouse.move(x, y, { steps: 10 });
    await page.mouse.up();
  };
  // Let go in the middle of the bottom, he floats back and asks again.
  const { width, height } = page.viewportSize()!;
  await dragTo(width / 2, height - 60);
  await expect(misty).toHaveCSS('top', `${height / 2}px`);
  await expect(welcome).toHaveAttribute('data-step', 'home');
  // Let go in the bottom-left corner: that is his home, and the welcome goes on.
  await dragTo(50, height - 50);
  await expect(welcome).toHaveAttribute('data-step', 'who');
  await expect(welcome.getByTestId('firstrun-pond')).toBeVisible();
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
