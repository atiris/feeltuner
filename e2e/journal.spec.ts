import { expect, gotoSettings, test } from './fixtures';

test('a double tap on a quick-log tile saves one entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('worry');
  await page.locator('.tile[data-concept="worry"]').dblclick();
  await expect(page.getByRole('status')).toContainText('Logged');
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
});

test('quick log, edit, undo a delete and pin an event', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // An empty journal floats a pond and offers the first log.
  await page.goto('/#/journal');
  const empty = page.getByTestId('journal-empty');
  await expect(empty.locator('.pond')).toBeVisible();
  await empty.getByRole('button', { name: 'Log a feeling' }).click();

  // The composer: a family, a feeling, pour it into Misty, confirm.
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-drop="section:threat"]').click();
  await dialog.locator('[data-drop="concept:worry"]').click();
  await page.getByRole('button', { name: 'Pour into Misty' }).click();
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog.getByTestId('body-after')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  // Journal: the entry is there; open it and edit the note.
  await page.goto('/#/journal');
  await page.locator('.row[data-entry]').first().click();
  await page.getByLabel('A note for yourself').fill('a quiet walk');
  // The whole entry is editable: a feeling logged late moves to when it happened.
  const earlier = new Date(Date.now() - 3 * 86_400_000);
  earlier.setMinutes(earlier.getMinutes() - earlier.getTimezoneOffset());
  await page.getByLabel('When').fill(earlier.toISOString().slice(0, 16));
  await page.locator('[data-area="work"]').click();
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.locator('.row[data-entry]').first()).toContainText('a quiet walk');
  await page.locator('.row[data-entry]').first().click();
  await expect(page.locator('[data-area="work"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByLabel('When')).toHaveValue(earlier.toISOString().slice(0, 16));
  await page.getByRole('button', { name: 'Close' }).click();

  // Delete and undo.
  await page.locator('.row[data-entry]').first().click();
  await page.getByRole('button', { name: 'Delete' }).click();
  await expect(page.locator('.row[data-entry]')).toHaveCount(0);
  await page.getByRole('status').getByRole('button', { name: 'Undo' }).click();
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);

  // Pin as a key event.
  await page.locator('.row[data-entry]').first().click();
  await page.getByRole('button', { name: 'Pin as key event' }).click();
  await expect(page.getByLabel('Title')).toHaveValue('');
  await page.getByLabel('Title').fill('Moved house');
  await page.getByRole('button', { name: 'Save event' }).click();
  await expect(page.locator('.row[data-event]')).toContainText('Moved house');
  await expect(page.locator('.row[data-entry]').first()).toContainText('key event');

  expect(errors).toEqual([]);
});

test('a long journal opens on its newest days and pages back to an old entry', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  const DAY = 86_400_000;
  const start = Date.now() - 200 * DAY;
  const entries = Array.from({ length: 200 }, (_, i) => ({
    id: `long-${String(i).padStart(4, '0')}-0000-4000-8000-000000000000`,
    profileId: 'default',
    time: start + i * DAY,
    feelings: [{ conceptId: i % 2 ? 'calm' : 'joy', intensity: 1 + (i % 5) }],
    bodyStates: [],
    body: [],
    areas: [],
    tag: '',
    note: i === 0 ? 'the very first entry' : '',
    shareLevel: 'private',
  }));
  const data = { format: 'feeltuner-export', v: 1, profiles: [], entries };

  await gotoSettings(page);
  await page.getByTestId('import-file').setInputFiles({ name: 'long.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)) });
  await page.getByTestId('import-run').click();
  await expect(page.getByTestId('import-summary')).toContainText('Added 200', { timeout: 30_000 });

  await page.goto('/#/journal');
  const rows = page.locator('.row[data-entry]');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeLessThan(100);

  // Scrolling down pages in the older days until the first entry is there.
  const first = page.locator(`.row[data-entry="${entries[0]!.id}"]`);
  for (let i = 0; i < 100 && !(await first.count()); i++) await page.mouse.wheel(0, 3000);
  await first.click();
  await expect(page.getByLabel('A note for yourself')).toHaveValue('the very first entry');
  expect(errors).toEqual([]);
});

test('closing the entry sheet returns focus to the journal row', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('calm');
  await page.locator('.tile[data-concept="calm"]').click();
  await page.goto('/#/journal');
  const row = page.locator('.row[data-entry]').first();
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(row).toBeFocused();
});
