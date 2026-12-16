import { expect, test } from './fixtures';

test('quick log, edit, undo a delete and pin an event', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // An empty journal floats a pond and offers the first log.
  await page.goto('/#/journal');
  const empty = page.getByTestId('journal-empty');
  await expect(empty.locator('.pond')).toBeVisible();
  await empty.getByRole('link', { name: 'Log a feeling' }).click();
  await expect(page).toHaveURL(/#\/log$/);

  // Quick log: search, tap the drop - saved at the default strength, with an undo toast.
  await page.getByLabel('Search a feeling').fill('calm');
  await page.locator('.tile[data-concept="calm"]').click();
  await expect(page.getByRole('status')).toContainText('Logged: Calm');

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
