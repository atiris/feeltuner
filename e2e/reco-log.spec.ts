import { expect, logFeeling, test } from './fixtures';

test('an exercise that helped moves up in what now and shows on Patterns after 3 offers', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // Five entries: Patterns shows its sections past the sparse invitation.
  for (let i = 0; i < 5; i++) await logFeeling(page, 'worry');

  const openWhatNow = async () => {
    await page.goto('/#/journal');
    await page.locator('.row[data-entry]').first().click();
    await page.getByRole('button', { name: 'What now' }).click();
    const dialog = page.getByRole('dialog', { name: 'What now' });
    await expect(dialog.getByTestId('support')).toBeVisible();
    return dialog;
  };
  const order = async (dialog: Awaited<ReturnType<typeof openWhatNow>>) =>
    dialog.getByTestId('support').locator('button[data-scenario]').evaluateAll((bs) => bs.map((b) => b.getAttribute('data-scenario')!));

  let dialog = await openWhatNow();
  const before = await order(dialog);
  expect(before.length).toBeGreaterThan(1);
  // The last listed exercise is opened and answered "Partly".
  const id = before.at(-1)!;
  const item = dialog.getByTestId('support').locator('li', { has: page.locator(`button[data-scenario="${id}"]`) });
  const title = (await item.locator('strong').textContent())!.trim();
  await item.getByRole('button', { name: 'Try it' }).click();
  const card = dialog.getByTestId('support-card');
  while (await card.getByRole('button', { name: 'Next' }).isVisible()) await card.getByRole('button', { name: 'Next' }).click();
  await card.getByRole('button', { name: 'Partly' }).click();
  await card.getByRole('button', { name: 'Done' }).click();
  await dialog.getByRole('button', { name: 'Close' }).click();

  // Reopened: the answer weighs, the exercise is listed earlier and named as one that helped.
  dialog = await openWhatNow();
  const after = await order(dialog);
  expect(after.indexOf(id)).toBeGreaterThanOrEqual(0);
  expect(after.indexOf(id)).toBeLessThan(before.indexOf(id));
  await dialog.getByRole('button', { name: 'Close' }).click();
  dialog = await openWhatNow();
  await dialog.getByRole('button', { name: 'Close' }).click();

  // Three offers, one helped: "What helped you" on Patterns.
  await page.goto('/#/journal/stats');
  await expect(page.getByTestId('stats-helped')).toContainText(`${title}: helped 1 of 3 times`);

  expect(errors).toEqual([]);
});
