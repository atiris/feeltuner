import { confirmEntry, expect, logFeeling, test, type Page } from './fixtures';

const day = (d: number): Date => new Date(2026, 2, d, 10, 0);

/** Pours a feeling under in between (the crossroads) through the composer. */
async function logSurprise(page: Page): Promise<void> {
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  for (const drop of ['concept:in_between', 'concept:surprise']) await dialog.locator(`[data-drop="${drop}"]`).click();
  await page.getByRole('button', { name: 'Pour into Misty' }).click();
  await confirmEntry(dialog);
}

test('a week drifting from the harbor to the crossroads offers the prevention card with its reason', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // Calm days in the harbor, then mixed feelings twice a day: the move to the crossroads lands this week.
  for (const d of [1, 2, 3, 4]) {
    await page.clock.setFixedTime(day(d));
    await logFeeling(page, 'calm');
  }
  for (const d of [6, 7, 8, 9]) {
    await page.clock.setFixedTime(day(d));
    await logSurprise(page);
    await logSurprise(page);
  }

  await page.goto('/#/journal');
  await page.locator('.row[data-entry]').first().click();
  await page.getByRole('button', { name: 'What now' }).click();
  const sheet = page.getByRole('dialog', { name: 'What now' });
  const card = sheet.getByTestId('support').locator('li', { has: page.locator('[data-scenario="prevent_crossroads"]') });
  await expect(card.getByTestId('support-reason')).toHaveText('This week you have been moving toward the crossroads.');

  expect(errors).toEqual([]);
});
