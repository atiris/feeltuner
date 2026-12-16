import { expect, test } from './fixtures';

test('the sandbox pours two feelings, shows their blend and saves nothing', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/#/sandbox');
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await expect(dialog.locator('[data-role="sandbox-tag"]')).toContainText('nothing is saved');

  // Joy, then fear: two pours; no context drops in the sandbox.
  await dialog.locator('[data-drop="section:approach"]').click();
  await dialog.locator('[data-drop="concept:joy"]').click();
  await page.getByRole('button', { name: 'Pour into Misty' }).click();
  await expect(dialog.locator('[data-drop="context:relation"]')).toHaveCount(0);
  await dialog.locator('[data-drop="section:threat"]').click();
  await dialog.locator('[data-drop="concept:fear"]').click();
  await page.getByRole('button', { name: 'Pour into Misty' }).click();

  // Confirm shows the meaning and the known blend instead of saving.
  await dialog.locator('[data-role="confirm"]').click();
  const meaning = dialog.locator('[data-role="meaning"]');
  await expect(meaning.locator('[data-role="blend"]')).toContainText('Stage fright');
  await expect(meaning).toContainText('fearing it at the same time');

  // Empty starts over; nothing was written to the journal.
  await meaning.locator('[data-role="empty"]').click();
  await expect(dialog.locator('[data-role="confirm"]')).toBeDisabled();
  await dialog.locator('[data-role="cancel"]').click();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/#\/$/);
  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(0);
  expect(errors).toEqual([]);
});
