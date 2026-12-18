import { expect, gotoSettings, logFeeling, pourFeeling, test } from './fixtures';

test('a double tap on the confirm drop saves one entry', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const dialog = await pourFeeling(page, 'worry');
  await dialog.locator('[data-role="confirm"]').dblclick();
  await expect(page.getByRole('status')).toContainText('Logged');
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
});

test('quick log, edit, undo a delete and pin an event', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // An empty journal offers the first log, with no drops to drag.
  await page.goto('/#/journal');
  const empty = page.getByTestId('journal-empty');
  await expect(empty.getByRole('button', { name: 'Log a feeling' })).toBeVisible();
  await empty.getByRole('button', { name: 'Log a feeling' }).click();

  // The composer: a family, a feeling, pour it into Misty, confirm.
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-drop="concept:fear"]').click();
  await dialog.locator('[data-drop="concept:worry"]').click();
  await page.getByRole('button', { name: 'Pour into Misty' }).click();
  await dialog.locator('[data-role="confirm"]').click();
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
  await page.getByRole('dialog', { name: 'Entry' }).getByRole('button', { name: 'Close' }).click();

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
    kind: 'mind',
    feelings: [{ conceptId: i % 2 ? 'calm' : 'joy', intensity: 1 + (i % 5) }],
    bodyStates: [],
    body: [],
    areas: [],
    tag: '',
    note: i === 0 ? 'the very first entry' : '',
    shareLevel: 'private',
  }));
  const data = { format: 'feeltuner-export', v: 3, profiles: [], entries };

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
  await logFeeling(page, 'calm');
  await page.goto('/#/journal');
  const row = page.locator('.row[data-entry]').first();
  await row.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toBeHidden();
  await expect(row).toBeFocused();
});

test('filter the journal by area through the choice panel, delete a body record through its bead and undo', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const now = Date.now();
  const base = { profileId: 'default', bodyStates: [], body: [], tag: '', note: '', shareLevel: 'private' };
  const entries = [
    { ...base, id: 'area-0000-0000-4000-8000-000000000001', time: now - 3_600_000, kind: 'mind', feelings: [{ conceptId: 'calm', intensity: 3 }], areas: ['work'] },
    { ...base, id: 'area-0000-0000-4000-8000-000000000002', time: now - 7_200_000, kind: 'mind', feelings: [{ conceptId: 'joy', intensity: 3 }], areas: [] },
    { ...base, id: 'area-0000-0000-4000-8000-000000000003', time: now - 10_800_000, kind: 'body', feelings: [], areas: [], energy: 4 },
  ];
  await gotoSettings(page);
  await page.getByTestId('import-file').setInputFiles({ name: 'areas.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ format: 'feeltuner-export', v: 3, profiles: [], entries })) });
  await page.getByTestId('import-run').click();
  await expect(page.getByTestId('import-summary')).toContainText('Added 3', { timeout: 30_000 });

  await page.goto('/#/journal');
  const rows = page.locator('.row[data-entry]');
  await expect(rows).toHaveCount(3);

  // A body record has its own delete bead; the toast brings it back.
  await page.locator('.row[data-kind="body"]').getByRole('button', { name: 'Remove this record' }).click();
  await expect(rows).toHaveCount(2);
  await page.getByRole('status').getByRole('button', { name: 'Undo' }).click();
  await expect(rows).toHaveCount(3);

  await page.getByRole('button', { name: 'Filters' }).click();
  await page.getByTestId('filter-area').click();
  await page.getByRole('dialog', { name: 'Comes from' }).getByRole('option', { name: 'Work or school' }).click();
  await expect(rows).toHaveCount(1);
  expect(errors).toEqual([]);
});
