import { expect, test } from './fixtures';

test('the composer unfolds a family, pours a feeling into Misty and saves the entry', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await page.goto('/');
  const misty = page.getByRole('button', { name: 'Misty' });
  await misty.click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await expect(dialog).toBeVisible();
  const confirm = dialog.locator('[data-role="confirm"]');
  await expect(confirm).toBeDisabled();
  // The actions sit on Misty's home row, in the lower 15 % of the viewport.
  const box = (await confirm.boundingBox())!;
  expect(box.y + box.height / 2).toBeGreaterThan(page.viewportSize()!.height * 0.85);

  // The eight basic feelings and the body section; a feeling unfolds its children.
  await expect(dialog.locator('[data-role="choice"][data-drop^="concept:"]')).toHaveCount(8);
  await expect(dialog.locator('[data-role="choice"][data-drop="section:body"]')).toHaveCount(1);
  await dialog.locator('[data-drop="concept:sadness"]').click();
  await expect(dialog.locator('[data-role="marked"]')).toHaveAttribute('data-drop', 'concept:sadness');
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

  // Misty asks for it in his bubble, shows "+" and takes the marked feeling into the mixer.
  await expect(dialog.locator('[data-role="misty-says"]')).toContainText('Pour it into me?');
  await page.getByRole('button', { name: 'Pour into Misty' }).click();
  await expect(marked).toHaveAttribute('data-drop', 'context:source');
  await expect(dialog.locator('[data-role="mixed"][data-drop="concept:grief"]')).toBeVisible();
  await expect(confirm).toBeEnabled();

  // After the first pour Misty asks where it comes from; the area defaults to "Myself", shown in his bubble.
  const chips = dialog.locator('[data-role="chips"]');
  await expect(dialog.locator('[data-role="misty-says"]')).toContainText('Where does it come from?');
  await expect(chips).toContainText('Myself');
  await dialog.locator('[data-drop="source:partner"]').click();
  await expect(chips).toContainText('Partner');
  // Around asks which part of it; its areas replace the earlier answer.
  await dialog.locator('[data-drop="context:source"]').click();
  await dialog.locator('[data-drop="source:around"]').click();
  await dialog.locator('[data-drop="area:work"]').click();
  await expect(dialog.locator('[data-drop="area:work"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(chips).toContainText('Work or school');
  await expect(chips).not.toContainText('Partner');
  await dialog.locator('[data-role="back"]').click();
  await dialog.locator('[data-role="back"]').click();
  await dialog.locator('[data-drop="context:place"]').click();
  await dialog.locator('[data-drop="place:home"]').click();
  await expect(chips).toContainText('At home');
  await dialog.locator('[data-role="back"]').click();

  // Body: a region then a sensation, in the overlay.
  await dialog.locator('[data-drop="context:body"]').click();
  await dialog.locator('[data-spot="front.chest"]').click();
  await page.getByTestId('body-spot-panel').getByRole('button', { name: 'tightness', exact: true }).click();
  await page.getByLabel('Close', { exact: true }).click();
  await dialog.locator('[data-role="panel-done"]').click();
  await expect(chips).toContainText('Body: 1');

  // Note: one line with an inline confirm.
  await dialog.locator('[data-drop="context:note"]').click();
  await dialog.locator('[data-role="note-input"]').fill('long day');
  await dialog.locator('[data-role="note-done"]').click();

  // Confirm saves through the shared path and closes the composer.
  await confirm.click();
  await expect(dialog).toHaveCount(0);

  await page.goto('/#/journal');
  const row = page.locator('.row[data-entry]');
  await expect(row).toHaveCount(1);
  await expect(row).toContainText('Grief');
  await expect(row).toContainText('Work or school');
  expect(errors).toEqual([]);
});
