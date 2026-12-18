import { expect, test } from './fixtures';

test('add a colleague under work, log a people record about them, see it in the journal and in Me', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await dialog.locator('[data-kind="people"]').click();
  const record = dialog.locator('[data-role="people-record"]');

  await record.locator('[data-group="work"]').click();
  await record.locator('[data-role="person-add"]').click();
  await record.locator('[data-role="person-name"]').fill('Ann');
  await record.locator('[data-role="person-save"]').click();
  await expect(record.locator('[data-role="person-add"]')).toHaveAttribute('aria-expanded', 'false');
  await expect(record.locator('[data-person]:not([data-person=""])')).toHaveAttribute('aria-checked', 'true');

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
  const rows = page.locator('.row.record[data-kind="people"]');
  await expect(rows).toHaveCount(1);
  await expect(rows.locator('[data-role="record-summary"]')).toHaveText('Work · Ann · Warmth 4 · To be appreciated');

  await page.goto('/#/me');
  const me = page.getByTestId('me-people');
  await expect(me.locator('[data-group="work"] [data-person]')).toHaveCount(1);
  // A new own group, then Ann joins it too: she is in two groups.
  await me.locator('[data-role="group-add"]').click();
  await me.locator('[data-role="new-group-name"]').fill('Choir');
  await me.locator('[data-role="new-group-save"]').click();
  await expect(me.locator('[data-group]:not([data-group-chip])')).toHaveCount(2);
  await me.locator('[data-group]:not([data-group="work"]) [data-role="member-add"]').click();
  await page.getByRole('option', { name: 'Ann' }).click();
  await expect(me.locator('[data-person]')).toHaveCount(2);
  // Leaving one group keeps her in the other.
  await me.locator('[data-group="work"] [data-role="person-leave"]').click();
  await expect(me.locator('[data-person]')).toHaveCount(1);
  // Deleting the own group (she is in it) asks, then leaves her ungrouped.
  await me.locator('[data-role="group-delete"]').click();
  await me.locator('[data-role="group-confirm-yes"]').click();
  await expect(me.locator('[data-role="ungrouped"] [data-person]')).toHaveCount(1);
  await me.locator('[data-role="person-delete"]').click();
  await expect(me.locator('[data-person]')).toHaveCount(0);
});
