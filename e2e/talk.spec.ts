import { expect, gotoMe, test } from './fixtures';

test('family game gives each player a question in turn; partner mode shows a shared one', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // A second player: a named person of the family.
  await gotoMe(page);
  await page.locator('[data-group-chip="family"] .chip').click();
  await page.locator('[data-group="family"] [data-role="member-add"]').click();
  await page.getByRole('button', { name: 'New person' }).click();
  await page.locator('[data-role="new-name"]').fill('Oma');
  await page.locator('[data-role="new-save"]').click();
  await expect(page.locator('[data-group="family"] [data-person]')).toHaveCount(1);

  await page.goto('/#/talk');
  await expect(page.getByTestId('talk-ask')).toBeDisabled();
  await page.locator('[data-player^="n:"]').first().click();
  await page.locator('[data-player="p:default"]').click();
  await page.getByTestId('talk-ask').click();
  const first = await page.getByTestId('talk-player').innerText();
  const q1 = await page.getByTestId('talk-question').innerText();
  await page.getByTestId('talk-ask').click();
  expect(await page.getByTestId('talk-player').innerText()).not.toBe(first);
  expect(await page.getByTestId('talk-question').innerText()).not.toBe(q1);

  // Partner mode needs no players and shows one shared question.
  await page.locator('[data-mode="partner"]').click();
  await expect(page.getByTestId('talk-card')).toHaveCount(0);
  await page.getByTestId('talk-ask').click();
  await expect(page.getByTestId('talk-question')).not.toBeEmpty();
  await expect(page.getByTestId('talk-player')).toHaveCount(0);
  expect(errors).toEqual([]);
});
