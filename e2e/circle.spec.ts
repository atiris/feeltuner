import { expect, test } from './fixtures';

test('add mum, log a family entry about her, see it in the journal and in Me', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="family"]').click();
  const record = dialog.locator('[data-role="circle-record"]');

  await record.locator('[data-role="person-add"]').click();
  await record.locator('[data-role="person-name"]').fill('Mum');
  await record.locator('[data-role="person-role"]').selectOption('mother');
  await record.locator('[data-role="person-save"]').click();
  await expect(record.locator('[data-role="person-add"]')).toHaveAttribute('aria-expanded', 'false');

  await record.locator('[data-step="atmosphere"]').click();
  const warmth = record.locator('[data-atmosphere="warmth"]').getByRole('slider');
  const tension = record.locator('[data-atmosphere="tension"]').getByRole('slider');
  const before = await tension.boundingBox();
  await warmth.press('End');
  await warmth.press('ArrowLeft');
  await tension.press('Home');
  await tension.press('Delete');
  await expect(warmth).toHaveAttribute('aria-valuenow', '4');
  await expect(tension).not.toHaveAttribute('aria-valuenow', /.+/);
  expect(await tension.boundingBox()).toEqual(before);
  await record.locator('[data-step="needs"]').click();
  await record.locator('[data-need="appreciation"]').click();

  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  await page.goto('/#/journal');
  const rows = page.locator('.row.record[data-kind="family"]');
  await expect(rows).toHaveCount(1);
  await expect(rows.locator('[data-role="record-summary"]')).toHaveText('Mum · Warmth 4 · To be appreciated');

  await page.goto('/#/me');
  await page.getByTestId('me-people').locator('summary').click();
  await expect(page.getByTestId('me-people').locator('li')).toHaveCount(1);
});
