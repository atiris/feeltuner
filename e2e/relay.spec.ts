import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, gotoSettings, test, type Page } from './fixtures';

// The relay is the private sibling repository; without it (or its .env) this spec skips.
const SERVER = resolve('..', 'feeltuner-server');
const ready = existsSync(join(SERVER, 'src', 'main.ts')) && existsSync(join(SERVER, '.env'));

let relay: ChildProcess | undefined;

async function startRelay(port: number): Promise<string> {
  const url = `http://127.0.0.1:${port}`;
  relay = spawn(process.execPath, ['--env-file', join(SERVER, '.env'), 'src/main.ts'], {
    cwd: SERVER,
    env: { ...process.env, PORT: String(port), DB_PATH: join(mkdtempSync(join(tmpdir(), 'ft-relay-')), 'relay.db') },
    stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${url}/healthz`).then((r) => r.ok, () => false)) return url;
    await new Promise((ok) => setTimeout(ok, 100));
  }
  throw new Error('the relay did not start');
}

test.afterEach(() => {
  relay?.kill();
  relay = undefined;
});

async function saveCode(page: Page): Promise<string> {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('people-save').click()]);
  return download.path();
}

async function enableRelay(page: Page, url: string): Promise<void> {
  await gotoSettings(page);
  await page.getByTestId('relay-url').fill(url);
  await page.getByTestId('relay-settings').getByRole('switch').click();
  await expect(page.getByTestId('relay-status')).toBeVisible();
  await expect(page.getByTestId('relay-settings').getByRole('switch')).toBeChecked();
}

async function addPeer(page: Page, file: string, name: string): Promise<void> {
  await page.getByTestId('people-file').setInputFiles(file);
  await page.getByTestId('people-confirm').getByLabel('Name').fill(name);
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

test('a talk request goes through the relay and is answered', async ({ page: a, browser }, info) => {
  test.skip(!ready, 'needs ../feeltuner-server with a .env');
  const url = await startRelay(info.project.name === 'mobile' ? 8791 : 8792);
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: a.viewportSize() });
  const b = await context.newPage();
  await b.addLocatorHandler(b.getByTestId('firstrun-skip'), (skip) => skip.click());
  for (const p of [a, b]) await p.emulateMedia({ reducedMotion: 'reduce' });

  await enableRelay(a, url);
  await enableRelay(b, url);
  for (const p of [a, b]) await p.goto('/#/people');
  await a.getByTestId('people-mine').click();
  await addPeer(b, await saveCode(a), 'Alex');
  await b.getByTestId('people-mine').click();
  await addPeer(a, await saveCode(b), 'Bea');

  // Alex asks Bea to talk about something; Bea sees it and answers.
  const toBea = a.locator('.peer').filter({ hasText: 'Bea' });
  await toBea.getByTestId('talk-ask').click();
  await toBea.getByTestId('talk-topic').fill('the weekend');
  await toBea.getByTestId('talk-send').click();
  await expect(toBea.locator('.msg[data-dir="out"]')).toContainText('the weekend');

  await b.goto('/#/people');
  await b.reload();
  const fromAlex = b.locator('.peer').filter({ hasText: 'Alex' });
  await expect(fromAlex.locator('.msg[data-dir="in"]')).toContainText('the weekend', { timeout: 15_000 });
  await fromAlex.locator('[data-answer]').first().click();
  await expect(fromAlex.locator('.msg[data-dir="in"]')).toContainText('You answered');

  // The answer returns to Alex.
  await a.reload();
  await expect(toBea.locator('.msg[data-dir="out"]')).toContainText('Answered: Now', { timeout: 15_000 });
  await context.close();
});

test('a help call shows on the other home and is answered from there', async ({ page: a, browser }, info) => {
  test.skip(!ready, 'needs ../feeltuner-server with a .env');
  const url = await startRelay(info.project.name === 'mobile' ? 8793 : 8794);
  const context = await browser.newContext({ baseURL: info.project.use.baseURL, viewport: a.viewportSize() });
  const b = await context.newPage();
  await b.addLocatorHandler(b.getByTestId('firstrun-skip'), (skip) => skip.click());
  for (const p of [a, b]) await p.emulateMedia({ reducedMotion: 'reduce' });

  await enableRelay(a, url);
  await enableRelay(b, url);
  for (const p of [a, b]) await p.goto('/#/people');
  await a.getByTestId('people-mine').click();
  await addPeer(b, await saveCode(a), 'Alex');
  await b.getByTestId('people-mine').click();
  await addPeer(a, await saveCode(b), 'Bea');

  await a.locator('.peer').filter({ hasText: 'Bea' }).getByTestId('help-call').click();

  // Bea is not on the people page: the call waits on her home.
  await b.goto('/#/');
  await b.reload();
  const card = b.getByTestId('people-news');
  await expect(card).toContainText('Alex needs you now', { timeout: 15_000 });
  await card.locator('[data-answer="coming"]').click();
  await expect(card).toHaveCount(0);

  await a.reload();
  await expect(a.locator('.peer').filter({ hasText: 'Bea' }).locator('.msg[data-kind="help"]')).toContainText('Answered: On my way', {
    timeout: 15_000,
  });
  await context.close();
});
