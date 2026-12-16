import { expect, gotoSettings, test, type Page } from './fixtures';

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
  // The code is derived asynchronously, so wait for it before reading it.
  const code = (p: Page) => p.locator('.peer .code').first();
  await expect(code(a)).toHaveText(/^\d{3} \d{3}$/);
  await expect(code(b)).toHaveText(await code(a).innerText());

  // Alex shares a feeling in full with a talk request and a need.
  await gotoSettings(a);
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
  // The own status shows its age and an alternative next to the chosen need.
  await expect(a.getByTestId('my-needs-since')).toBeVisible();
  await expect(a.getByTestId('my-need-alt')).toContainText('If touch is too much');
  await a.getByTestId('people-send').click();
  const state = await saveCode(a);

  await b.getByTestId('people-file').setInputFiles(state);
  await expect(b.getByTestId('people-status')).toHaveText('New state from Alex.');
  const card = b.locator('.peer').filter({ hasText: 'Alex' });
  await expect(card.locator('[data-shared-entry]')).toContainText('Calm');
  await expect(card.getByText('Wants to talk')).toBeVisible();
  await expect(card).toContainText('Touch or a hug');
  await expect(card.getByTestId('peer-advice')).toBeVisible();
  // The advice starts with the need they named.
  await expect(card.getByTestId('need-advice')).toContainText('touch or a hug');

  // The talk flag also waits on the reader's home until answered.
  await b.goto('/#/');
  const news = b.getByTestId('people-news').locator('[data-kind="ask"]');
  await expect(news).toContainText('Alex');
  await news.locator('[data-answer]').first().click();
  await expect(b.getByTestId('people-news')).toHaveCount(0);
  await b.goto('/#/people');

  // The same file again changes nothing.
  await b.getByTestId('people-file').setInputFiles(state);
  await expect(b.getByTestId('people-status')).toHaveText('You already have this state.');
  await context.close();
});

test('an area on a quick log shows in stats and as "about work" for the partner', async ({ page: a, browser }, info) => {
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: a.viewportSize() });
  const b = await context.newPage();
  await b.addLocatorHandler(b.getByTestId('firstrun-skip'), (skip) => skip.click());
  for (const p of [a, b]) {
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.goto('/#/people');
  }
  await a.getByTestId('people-mine').click();
  await addPeer(b, await saveCode(a), 'Alex');
  await b.getByTestId('people-mine').click();
  await addPeer(a, await saveCode(b), 'Bea');

  // Four older entries so the patterns are not sparse, then a quick log with an area.
  await a.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const req = indexedDB.open('feeltuner');
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
    const tx = db.transaction('entries', 'readwrite');
    for (let i = 1; i <= 4; i++) {
      tx.objectStore('entries').put({
        id: `seed-${i}`,
        profileId: 'default',
        time: Date.now() - i * 86_400_000,
        feelings: [{ conceptId: 'calm', intensity: 2 }],
        bodyStates: [],
        body: [],
        tag: '',
        note: '',
        shareLevel: 'private',
      });
    }
    await new Promise((ok) => (tx.oncomplete = ok));
    db.close();
  });
  await gotoSettings(a);
  await a.getByTestId('share-settings').locator('[data-level="feeling"]').click();
  await a.goto('/#/log');
  await a.getByLabel('Search a feeling').fill('anger');
  await a.locator('.tile[data-concept="anger"]').click();
  await a.getByTestId('body-after').getByRole('button', { name: 'Skip' }).click();
  await a.getByTestId('area-after').locator('[data-area="work"]').click();
  await expect(a.getByTestId('area-after').locator('[data-area="work"]')).toHaveAttribute('aria-pressed', 'true');
  await a.getByTestId('area-after').getByRole('button', { name: 'Done' }).click();

  await a.goto('/#/journal/city');
  await a.getByRole('tab', { name: 'Patterns' }).click();
  await expect(a.getByTestId('stats-areas').locator('li[data-area="work"]')).toContainText('Anger 1');

  await a.goto('/#/people');
  await a.getByTestId('people-send').click();
  await b.getByTestId('people-file').setInputFiles(await saveCode(a));
  const card = b.locator('.peer').filter({ hasText: 'Alex' });
  await expect(card.getByTestId('peer-areas')).toHaveText('about work');
  await expect(card.getByTestId('not-about-you')).toBeVisible();
  await context.close();
});

test('pairing again under the same name replaces the old pairing', async ({ page: a, browser }, info) => {
  const phone = async (): Promise<Page> => {
    const p = await (await browser.newContext({ baseURL: info.project.use.baseURL, viewport: a.viewportSize() })).newPage();
    await p.addLocatorHandler(p.getByTestId('firstrun-skip'), (skip) => skip.click());
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.goto('/#/people');
    await p.getByTestId('people-mine').click();
    return p;
  };
  await a.emulateMedia({ reducedMotion: 'reduce' });
  await a.goto('/#/people');
  await a.getByTestId('people-file').setInputFiles(await saveCode(await phone()));
  await a.getByTestId('people-confirm').getByLabel('Name').fill('Bea');
  await a.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(a.locator('.peer')).toHaveCount(1);

  // Bea on a new phone: same name, new key; the confirm offers to replace.
  await a.getByTestId('people-file').setInputFiles(await saveCode(await phone()));
  await a.getByTestId('people-confirm').getByLabel('Name').fill('Bea');
  await expect(a.getByTestId('people-replace').getByRole('checkbox')).toBeChecked();
  await a.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(a.getByTestId('people-status')).toHaveText('Paired. Now let them scan your code too.');
  await expect(a.locator('.peer')).toHaveCount(1);
});
