import { expect, test, type Page } from './fixtures';

/** Logs worry and opens what-now on it from the journal. */
async function openWhatNow(page: Page) {
  await page.goto('/#/log');
  await page.getByLabel('Search a feeling').fill('worry');
  await page.locator('.tile[data-concept="worry"]').click();
  await expect(page.getByRole('status')).toContainText('Logged');
  await page.goto('/#/journal');
  await page.locator('.row[data-entry]').first().click();
  await page.getByRole('button', { name: 'What now' }).click();
  return page.getByRole('dialog', { name: 'What now' });
}

test('suggestions come from the rules while smart suggestions are off', async ({ page }) => {
  const dialog = await openWhatNow(page);
  await expect(dialog.getByTestId('support')).toHaveAttribute('data-engine', 'rules');
  await expect(dialog.getByRole('button', { name: 'Try it' }).first()).toBeVisible();
});

test('a mocked browser model picks a scenario and the app renders its own localized texts', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const external: string[] = [];
  page.on('request', (r) => !r.url().startsWith('http://127.0.0.1') && !r.url().startsWith('data:') && external.push(r.url()));
  // A stand-in for the browser's built-in model: it picks the first offered exercise.
  await page.addInitScript(() => {
    const session = {
      prompt: async (text: string) => {
        const id = /^- ([a-z0-9_]+):/m.exec(text)?.[1] ?? '';
        (window as unknown as { lastPrompt: string }).lastPrompt = text;
        return JSON.stringify({ scenarioIds: [id], reasonCodes: ['general'], urgency: 'none' });
      },
      destroy: () => {},
    };
    (window as unknown as { LanguageModel: unknown }).LanguageModel = {
      availability: async () => 'available',
      create: async () => session,
    };
  });

  await page.goto('/#/settings');
  const section = page.getByTestId('ai-settings');
  await expect(section.getByTestId('ai-runtime')).toHaveText('The model built into your browser');
  await section.getByRole('switch', { name: 'Smart suggestions on this device' }).click();
  await expect(section.getByRole('switch')).toHaveAttribute('aria-checked', 'true');

  const dialog = await openWhatNow(page);
  const support = dialog.getByTestId('support');
  await expect(support).toHaveAttribute('data-engine', 'model');
  await expect(support.getByTestId('ai-picked')).toHaveText('Chosen by the model on this device');
  await expect(support.getByText('A gentle option for any moment.')).toBeVisible();
  const prompt = await page.evaluate(() => (window as unknown as { lastPrompt: string }).lastPrompt);
  expect(prompt).toContain('Feelings now: worry');
  expect(external).toEqual([]);
  expect(errors).toEqual([]);
});
