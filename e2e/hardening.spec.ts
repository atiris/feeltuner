import AxeBuilder from '@axe-core/playwright';
import { expect, test } from './fixtures';

test('language switch keeps the history and translates the views', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('calm');
  await page.locator('.tile[data-concept="calm"]').click();
  await expect(page.getByRole('status')).toContainText('Logged: Calm');

  await page.goto('/#/settings');
  await page.getByTestId('look-settings').getByRole('button', { name: 'Slovak' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk');

  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
  await expect(page.locator('.row[data-entry]').first()).toContainText('Pokoj');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
});

// Views that render without a second profile or a permission; the lab is a developer view.
const VIEWS = ['', 'tune', 'log', 'body', 'journal', 'city', 'sandbox', 'settings', 'help', 'people'];

test('no view has a serious accessibility violation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const view of VIEWS) {
    await page.goto(`/#/${view}`);
    await page.waitForTimeout(400);
    const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${view || 'home'}: ${v.id} (${v.nodes.length})`)).toEqual([]);
  }
});
