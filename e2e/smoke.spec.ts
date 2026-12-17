import { expect, test } from './fixtures';

test.describe('shell', () => {
  test.use({ locale: 'sk-SK' });

  test('follows the browser language and loads offline after the first visit', async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'sk');
    await expect(page.getByRole('heading', { name: 'FeelTuner – Ako sa cítiš?', level: 1 })).toBeVisible();

    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await page.reload();
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);

    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: 'FeelTuner', level: 1 })).toBeVisible();

    await page.goto('/#/settings');
    await expect(page.getByRole('heading', { name: 'Nastavenia' })).toBeVisible();
    expect(errors).toEqual([]);
  });
});

test.describe('english', () => {
  test.use({ locale: 'de-DE' });

  test('falls back to English for unsupported browser languages', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.getByRole('heading', { name: 'FeelTuner – How do you feel?', level: 1 })).toBeVisible();
  });
});
