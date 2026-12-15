import { expect, test, type Page } from './fixtures';

/** Saves the code on screen as a file and returns its path. */
async function saveCode(page: Page): Promise<string> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('people-save').click()]);
  return download.path();
}

async function addPeer(page: Page, file: string, name: string): Promise<void> {
  await page.getByTestId('people-file').setInputFiles(file);
  await page.getByTestId('people-confirm').getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByTestId('people-status')).toHaveText('Paired. Now let them scan your code too.');
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

test('two devices pair and exchange a snapshot through files', async ({ page: a, browser }, info) => {
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: a.viewportSize() });
  const b = await context.newPage();
  await b.addLocatorHandler(b.getByTestId('firstrun-skip'), (skip) => skip.click());
  for (const p of [a, b]) {
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.goto('/#/people');
  }

  // Each shows a code, the other opens it.
  await a.getByTestId('people-mine').click();
  await addPeer(b, await saveCode(a), 'Alex');
  await b.getByTestId('people-mine').click();
  await addPeer(a, await saveCode(b), 'Bea');
  // Both sides show the same safety code.
  const code = (p: Page): Promise<string> => p.locator('.peer .code').first().innerText();
  expect(await code(a)).toMatch(/^\d{3} \d{3}$/);
  expect(await code(a)).toBe(await code(b));

  // Alex shares a feeling in full with a talk request and a need.
  await a.goto('/#/settings');
  await a.getByTestId('share-settings').locator('[data-level="full"]').click();
  await a.getByTestId('share-settings').locator('[data-need="touch"]').click();
  await a.goto('/#/log');
  await a.getByLabel('Search a feeling').fill('calm');
  await a.locator('.tile[data-concept="calm"]').click();
  await a.goto('/#/journal');
  await a.locator('.row[data-entry]').first().click();
  await a.getByLabel("Let's talk about this").check();
  await a.getByRole('button', { name: 'Save changes' }).click();

  await a.goto('/#/people');
  await a.getByTestId('people-send').click();
  const state = await saveCode(a);

  await b.getByTestId('people-file').setInputFiles(state);
  await expect(b.getByTestId('people-status')).toHaveText('New state from Alex.');
  const card = b.locator('.peer').filter({ hasText: 'Alex' });
  await expect(card.locator('[data-shared-entry]')).toContainText('Calm');
  await expect(card.getByText('Wants to talk')).toBeVisible();
  await expect(card).toContainText('Touch or a hug');
  await expect(card.getByTestId('peer-advice')).toBeVisible();

  // The same file again changes nothing.
  await b.getByTestId('people-file').setInputFiles(state);
  await expect(b.getByTestId('people-status')).toHaveText('You already have this state.');
  await context.close();
});
