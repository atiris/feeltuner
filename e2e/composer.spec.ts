import { expect, test } from './fixtures';

test('the composer unfolds a family, pours a feeling into Misty and saves the entry', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');
  const misty = page.getByRole('button', { name: 'Misty' });
  await misty.click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await expect(dialog).toBeVisible();
  const confirm = dialog.locator('[data-role="confirm"]');
  await expect(confirm).toBeDisabled();

  // The ring of families; a family spills its feelings, a feeling its children.
  await expect(dialog.locator('[data-role="choice"][data-drop^="section:"]')).toHaveCount(10);
  await dialog.locator('[data-drop="section:loss"]').click();
  await expect(dialog.locator('[data-role="marked"]')).toHaveAttribute('data-drop', 'section:loss');
  // The two ring neighbours stay as faint correction drops.
  await expect(dialog.locator('[data-role="correction"]')).toHaveCount(2);
  await dialog.locator('[data-drop="concept:sadness"]').click();
  await dialog.locator('[data-drop="concept:grief"]').click();
  const marked = dialog.locator('[data-role="marked"]');
  await expect(marked).toHaveAttribute('data-drop', 'concept:grief');

  // Back goes one layer up, the arrow keys set the strength of the marked drop.
  await dialog.locator('[data-role="back"]').click();
  await expect(marked).toHaveAttribute('data-drop', 'concept:sadness');
  await dialog.locator('[data-drop="concept:grief"]').click();
  await marked.focus();
  await page.keyboard.press('ArrowUp');
  await expect(marked).toHaveAccessibleName(/strength 4 of 5/);

  // Misty shows "+" and takes the marked feeling; the ring resets to the families.
  await page.getByRole('button', { name: 'Pour into Misty' }).click();
  await expect(marked).toHaveCount(0);
  await expect(dialog.locator('[data-drop="section:loss"]')).toBeVisible();
  await expect(confirm).toBeEnabled();

  // Confirm saves through the shared path and shows the after-log.
  await confirm.click();
  await expect(dialog.getByTestId('body-after')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  await page.goto('/#/journal');
  const row = page.locator('.row[data-entry]');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Grief');
  expect(errors).toEqual([]);
});
