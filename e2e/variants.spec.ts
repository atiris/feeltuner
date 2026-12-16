import { expect, test } from './fixtures';

test('the variants picker switches each area live and builds the instruction', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  // Locked without a stored choice or ?variants: no link in Settings.
  await page.goto('/#/settings');
  await page.getByTestId('about').waitFor();
  await expect(page.getByTestId('variants-link')).toHaveCount(0);

  await page.goto('/?variants#/variants');
  await expect(page.getByTestId('variants')).toBeVisible();
  const dock = page.locator('.dock');

  await page.locator('[data-area="backdrop"] [data-look="B"]').click();
  await page.locator('[data-area="misty"] [data-look="C"]').click();
  await page.locator('[data-area="menu"] [data-look="C"]').click();
  await expect(dock).toHaveAttribute('data-misty', 'C');
  await expect(dock).toHaveAttribute('data-menu', 'C');

  await page.locator('[data-area="backdrop"] [data-verdict="happy"]').click();
  await page.locator('[data-area="menu"] [data-verdict="happy"]').click();
  await expect(page.getByTestId('variants-text')).toHaveValue('Varianty: pozadie B (spokojný), Misty C (ďalšie varianty), menu C (spokojný)');

  await page.getByTestId('variants-copy').click();
  // Clipboard may be blocked in the runner; the text field above stays the fallback.
  expect(errors.filter((e) => !/clipboard/i.test(e))).toEqual([]);

  // A stored choice unlocks the link.
  await page.goto('/#/settings');
  await expect(page.getByTestId('variants-link')).toBeVisible();
});
