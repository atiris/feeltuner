import { expect, gotoSettings, confirmEntry, logFeeling, pourFeeling, seedEntries, test, type Page } from './fixtures';
import { levelTexts, questionLevels } from '../src/content/questions/levels';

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
  await logFeeling(a, 'calm');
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
  await seedEntries(
    a,
    [1, 2, 3, 4].map((i) => ({
      id: `seed-${i}`,
      profileId: 'default',
      time: Date.now() - i * 86_400_000,
      kind: 'mind',
      feelings: [{ conceptId: 'calm', intensity: 2 }],
      bodyStates: [],
      body: [],
      tag: '',
      note: '',
      shareLevel: 'private',
    })),
  );
  await gotoSettings(a);
  await a.getByTestId('share-settings').locator('[data-level="feeling"]').click();
  const dialog = await pourFeeling(a, 'anger');
  await dialog.locator('[data-drop="source:around"]').click();
  await dialog.locator('[data-drop="area:work"]').click();
  await expect(dialog.locator('[data-drop="area:work"]')).toHaveAttribute('aria-pressed', 'true');
  await confirmEntry(dialog);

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
  await expect(a.getByTestId('people-replace').getByRole('switch')).toBeChecked();
  await a.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(a.getByTestId('people-status')).toHaveText('Paired. Now let them scan your code too.');
  await expect(a.locator('.peer')).toHaveCount(1);
});

test('the limits of the person marked as partner narrow the draw on the other device', async ({ page: a, browser }, info) => {
  const allowed = new Set(
    ['closeness', 'future-together', 'us-two', 'intimate'].flatMap((c) => {
      const levels = questionLevels(c)!;
      return levelTexts(c)!.filter((_, i) => levels[i]!.spice === 0 && levels[i]!.trust <= 1);
    }),
  );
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

  // Alex keeps the game innocent and easy, and marks Bea as the partner who gets these limits.
  await a.goto('/#/talk');
  await a.locator('[data-mode="partner"]').click();
  await a.getByRole('slider', { name: 'Most spicy' }).press('Home');
  await a.getByRole('slider', { name: 'Deepest trust' }).press('Home');
  await a.goto('/#/people');
  await a.getByTestId('peer-partner').getByRole('switch').click();
  await expect(a.getByTestId('peer-partner').getByRole('switch')).toBeChecked();
  await a.getByTestId('people-send').click();
  const state = await saveCode(a);

  await b.getByTestId('peer-partner').getByRole('switch').click();
  await expect(b.getByTestId('peer-partner').getByRole('switch')).toBeChecked();
  await b.getByTestId('people-file').setInputFiles(state);
  await expect(b.getByTestId('people-status')).toHaveText('New state from Alex.');

  // Bea's own tracks stay at the defaults; the draw goes by Alex's lower limits.
  await b.goto('/#/talk');
  await b.locator('[data-mode="partner"]').click();
  await expect(b.getByRole('slider', { name: 'Most spicy' })).toHaveAttribute('aria-valuenow', '1');
  await expect(b.getByTestId('talk-partner-limits')).toHaveText('Partner: innocent, easy. The game goes by the lower of both.');
  for (let i = 0; i < allowed.size; i++) {
    await b.getByTestId('talk-ask').click();
    expect(allowed).toContain(await b.getByTestId('talk-question').innerText());
  }
  await context.close();
});
