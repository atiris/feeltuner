import { expect, gotoMe, test } from './fixtures';
import { levelTexts, questionLevels } from '../src/content/questions/levels';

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

test('partner limits: spice 0 and trust 1 draw only such questions and are remembered', async ({ page }) => {
  const allowed = new Set(
    ['closeness', 'future-together', 'us-two', 'intimate'].flatMap((c) => {
      const levels = questionLevels(c)!;
      return levelTexts(c)!.filter((_, i) => levels[i]!.spice === 0 && levels[i]!.trust <= 1);
    }),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/talk');
  await page.locator('[data-mode="partner"]').click();
  const spice = page.getByRole('slider', { name: 'Most spicy' });
  const trust = page.getByRole('slider', { name: 'Deepest trust' });
  await expect(spice).toHaveAttribute('aria-valuenow', '1');
  await expect(trust).toHaveAttribute('aria-valuenow', '2');
  await spice.press('Home');
  await trust.press('Home');
  await expect(page.getByTestId('talk-few')).toHaveCount(0);
  for (let i = 0; i < allowed.size; i++) {
    await page.getByTestId('talk-ask').click();
    expect(allowed).toContain(await page.getByTestId('talk-question').innerText());
  }
  await expect(page.getByTestId('talk-limits')).toHaveCount(0);
  await page.getByTestId('talk-new').click();
  await expect(trust).toHaveAttribute('aria-valuenow', '1');

  await page.reload();
  await page.locator('[data-mode="partner"]').click();
  await expect(spice).toHaveAttribute('aria-valuenow', '0');
  await expect(trust).toHaveAttribute('aria-valuenow', '1');
});
