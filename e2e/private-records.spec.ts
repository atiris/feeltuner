import { expect, gotoMe, test, type Page } from './fixtures';

async function pin(page: Page, digits: string): Promise<void> {
  for (const d of digits) await page.getByTestId('pin-pad').getByRole('button', { name: d, exact: true }).click();
}

test('partner and intimate records are saved sealed, locked away by the auto-lock and readable after the PIN', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();

  // A PIN on the profile and "record sex" on.
  await gotoMe(page);
  await page.getByRole('button', { name: 'Set a PIN' }).click();
  await pin(page, '1234');
  await pin(page, '1234');
  await page.getByRole('switch', { name: 'Record sex' }).click();

  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });

  await dialog.locator('[data-kind="partner"]').click();
  const partner = dialog.locator('[data-role="partner-record"]');
  await partner.locator('[data-need="romance"]').click();
  await partner.locator('[data-role="partner-next"]').click();
  await partner.locator('[data-need="time_together"]').click();
  await dialog.getByTestId('record-note').fill('Dinner by the river');
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  await dialog.locator('[data-kind="intimate"]').click();
  const intimate = dialog.locator('[data-role="intimate-record"]');
  await intimate.locator('[data-activity="touch"]').click();
  const satisfaction = intimate.locator('[data-scale="satisfaction"]').getByRole('slider');
  await satisfaction.press('End');
  await satisfaction.press('ArrowLeft');
  await dialog.getByTestId('record-note').fill('Slow evening');
  await dialog.locator('[data-role="confirm"]').click();
  await expect(dialog).toHaveCount(0);

  await page.goto('/#/journal');
  // Both land in the one journal as rows of their own type, each with its note.
  const partnerRow = page.locator('[data-record="partner"]');
  const intimateRow = page.locator('[data-record="intimate"]');
  await expect(partnerRow).toContainText('Romance');
  await expect(partnerRow).toContainText('Time together');
  await expect(partnerRow.locator('[data-role="record-note"]')).toHaveText('Dinner by the river');
  await expect(intimateRow).toContainText('Satisfaction 4/5');
  await expect(intimateRow.locator('[data-role="record-note"]')).toHaveText('Slow evening');
  await page.getByTestId('journal-search').fill('river');
  await expect(partnerRow).toHaveCount(1);
  await expect(intimateRow).toHaveCount(0);
  await page.getByTestId('journal-search').fill('');

  // Left alone, the profile locks; the PIN opens it and both records are readable again.
  await page.clock.fastForward('10:00');
  await expect(page.getByTestId('pin-pad')).toBeVisible();
  await expect(page.getByText('Slow evening')).toHaveCount(0);
  await pin(page, '1234');
  await expect(page.getByTestId('pin-pad')).toHaveCount(0);
  await expect(partnerRow).toHaveCount(1);
  await expect(intimateRow).toHaveCount(1);

  expect(errors).toEqual([]);
});
