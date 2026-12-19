import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { confirmWipe, expect, gotoSettings, logFeeling, test, type Page } from './fixtures';

// The relay is the private sibling repository; without it (or its .env) this spec skips.
const SERVER = resolve('..', 'feeltuner-server');
const ready = existsSync(join(SERVER, 'src', 'main.ts')) && existsSync(join(SERVER, '.env'));

let relay: ChildProcess | undefined;

async function startRelay(port: number): Promise<string> {
  const url = `http://127.0.0.1:${port}`;
  const db = join(mkdtempSync(join(tmpdir(), 'ft-relay-')), 'relay.db');
  relay = spawn(process.execPath, ['--env-file', join(SERVER, '.env'), 'src/main.ts'], {
    cwd: SERVER,
    env: { ...process.env, PORT: String(port), DB_PATH: db },
    stdio: 'ignore',
  });
  for (let i = 0; i < 100; i++) {
    if (await fetch(`${url}/healthz`).then((r) => r.ok, () => false)) {
      // The relay ships with registration by approval; the test accounts need no admin.
      const settings = new DatabaseSync(db);
      settings.exec("UPDATE settings SET value = 'open' WHERE key = 'registration_mode'");
      settings.close();
      return url;
    }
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
  await page.getByTestId('relay-settings').getByRole('switch', { name: 'Connect through a server' }).click();
  await expect(page.getByTestId('relay-status')).toBeVisible();
  await expect(page.getByTestId('relay-settings').getByRole('switch', { name: 'Connect through a server' })).toBeChecked();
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

test('one private partner record is shared on purpose and arrives as needs only', async ({ page: a, browser }, info) => {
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

  await a.goto('/#/');
  await a.getByRole('button', { name: 'Misty' }).click();
  await a.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = a.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="partner"]').click();
  await dialog.locator('[data-role="partner-record"] [data-need="romance"]').click();
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  await a.goto('/#/journal');
  await a.locator('[data-record="partner"] [data-role="private-share"]').click();
  await expect(a.getByText('Private record sent')).toBeVisible();

  await b.goto('/#/people');
  await b.reload();
  const fromAlex = b.locator('.peer').filter({ hasText: 'Alex' });
  await expect(fromAlex.getByTestId('record-msg')).toBeVisible({ timeout: 15_000 });
  await expect(fromAlex).toContainText('Romance');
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

test('a share made offline reaches the partner once the phone is back online', async ({ page: a, browser }, info) => {
  test.skip(!ready, 'needs ../feeltuner-server with a .env');
  const url = await startRelay(info.project.name === 'mobile' ? 8797 : 8798);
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
  await gotoSettings(a);
  await a.getByTestId('share-settings').locator('[data-level="full"]').click();

  // Alex flags a shared entry while offline; nothing can be sent yet.
  await logFeeling(a, 'calm');
  await a.goto('/#/journal');
  await a.context().setOffline(true);
  await a.locator('.row[data-entry]').first().click();
  await a.getByLabel("Let's talk about this").check();
  await a.getByRole('button', { name: 'Save changes' }).click();
  await a.context().setOffline(false);

  await b.goto('/#/people');
  await b.reload();
  await expect(b.locator('.peer').filter({ hasText: 'Alex' }).locator('.talk')).toBeVisible({ timeout: 15_000 });
  await context.close();
});

test('a flagged entry reaches the partner without a send tap', async ({ page: a, browser }, info) => {
  test.skip(!ready, 'needs ../feeltuner-server with a .env');
  const url = await startRelay(info.project.name === 'mobile' ? 8795 : 8796);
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

  // Alex logs a feeling, shares it in full with "let's talk"; Bea sees the ask without any send tap.
  await gotoSettings(a);
  await a.getByTestId('share-settings').locator('[data-level="full"]').click();
  await logFeeling(a, 'calm');
  await a.goto('/#/journal');
  await a.locator('.row[data-entry]').first().click();
  await a.getByLabel("Let's talk about this").check();
  await a.getByRole('button', { name: 'Save changes' }).click();
  await b.goto('/#/people');
  await b.reload();
  await expect(b.locator('.peer').filter({ hasText: 'Alex' }).locator('.talk')).toBeVisible({ timeout: 15_000 });

  await context.close();
});

test('with the relay unreachable, send falls back to the code and the file', async ({ page: a, browser }, info) => {
  test.skip(!ready, 'needs ../feeltuner-server with a .env');
  const url = await startRelay(info.project.name === 'mobile' ? 8799 : 8800);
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

  relay?.kill();
  await a.locator('.peer').filter({ hasText: 'Bea' }).getByTestId('people-send').click();
  await expect(a.getByTestId('people-status')).toContainText('not reachable');
  await expect(a.getByTestId('qr-code')).toBeVisible();
  await expect(a.getByTestId('people-save')).toBeVisible();
  await context.close();
});

test('the backup goes to the relay under a login name, and a wiped phone restores it on first run', async ({ page }, info) => {
  test.skip(!ready, 'needs ../feeltuner-server with a .env');
  const url = await startRelay(info.project.name === 'mobile' ? 8801 : 8802);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await logFeeling(page, 'calm');
  await enableRelay(page, url);

  const section = page.getByTestId('relay-backup');
  await section.getByRole('switch', { name: 'Back up to the relay' }).click();
  await section.getByTestId('relay-backup-name').fill('Misty.Pond');
  await section.getByTestId('relay-backup-password').fill('short');
  await expect(section.getByTestId('relay-backup-submit')).toBeDisabled();
  await section.getByTestId('relay-backup-password').fill('misty-pond-42');
  await section.getByTestId('relay-backup-submit').click();
  await expect(section.getByTestId('relay-backup-as')).toContainText('misty.pond');
  await expect(section.getByTestId('relay-backup-last')).toContainText('Last backup:', { timeout: 15_000 });

  await page.getByTestId('wipe').click();
  await page.removeLocatorHandler(page.getByTestId('firstrun-skip'));
  await confirmWipe(page);

  const welcome = page.getByRole('dialog', { name: 'Welcome' });
  await welcome.getByTestId('misty-continue').click();
  await welcome.getByTestId('firstrun-restore').click();
  await welcome.getByRole('switch', { name: 'Own server' }).click();
  await welcome.getByTestId('relay-restore-url').fill(url);
  await welcome.getByTestId('relay-backup-name').fill('misty.pond');
  await welcome.getByTestId('relay-backup-password').fill('wrong-password');
  await welcome.getByTestId('relay-restore-find').click();
  await expect(welcome.getByTestId('relay-backup-message')).toContainText('Wrong login name or password');
  await welcome.getByTestId('relay-backup-password').fill('misty-pond-42');
  await welcome.getByTestId('relay-restore-find').click();
  await expect(welcome.getByRole('radio')).toHaveCount(1);
  await welcome.getByTestId('relay-restore-run').click();
  await expect(page.getByTestId('firstrun-skip')).toHaveCount(0);

  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
  // The restored phone goes on backing up to the same name.
  await gotoSettings(page);
  await expect(page.getByTestId('relay-backup-as')).toContainText('misty.pond');
});
