import AxeBuilder from '@axe-core/playwright';
import { expect, logFeeling, test } from './fixtures';

test('language switch keeps the history and translates the views', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await logFeeling(page, 'calm');
  await expect(page.getByRole('status')).toContainText('Logged: Calm');

  await page.goto('/#/settings');
  await page.getByTestId('language-picker').click();
  await page.getByRole('combobox').fill('slovenc');
  await page.getByRole('option', { name: 'Slovenčina' }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk');

  await page.goto('/#/journal');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
  await expect(page.locator('.row[data-entry]').first()).toContainText('Pokoj');

  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('lang', 'sk');
  await expect(page.locator('.row[data-entry]')).toHaveCount(1);
});

// Views that render without a second profile or a permission; the lab is a developer view.
const VIEWS = ['', 'journal', 'city', 'sandbox', 'settings', 'help', 'people', 'stats', 'collection', 'me'];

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

test('the choice panel confirms several marks with the ring', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/design');
  const trigger = page.getByTestId('choice-ring-demo');
  await trigger.click();
  await page.getByRole('option', { name: /Item 5/ }).click();
  await page.getByRole('option', { name: /Item 7/ }).click();
  await page.getByTestId('choice-ring').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toContainText('3');
});

test('the multi choice panel unmarks the last row and still confirms from the footer', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/#/design');
  const trigger = page.getByTestId('choice-ring-demo');
  await trigger.click();
  const item = page.getByRole('option', { name: /Item 5/ });
  await item.click();
  await expect(page.getByText('Selected: 2')).toBeVisible();
  await item.click();
  await expect(page.getByText('Selected: 1')).toBeVisible();
  await page.getByTestId('choice-ring').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(trigger).toContainText('1');
});
