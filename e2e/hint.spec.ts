import { expect, test } from './fixtures';

test('Misty dragged onto a Tune drop tells about it; a tap still selects it', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/#/tune');
  // The first time Tune opens Misty says what he can do.
  await expect(page.getByTestId('misty-notice')).toContainText('Drag me onto it');
  await page.getByTestId('misty-notice').getByRole('button').click();

  for (let i = 0; i < 8 && (await page.locator('.tune').getAttribute('data-phase')) === 'ask'; i++) {
    await page.getByRole('button', { name: 'Yes', exact: true }).click();
  }
  await expect(page.locator('.tune')).toHaveAttribute('data-phase', 'result');

  // A drop not chosen yet: its center sits a radius above its label.
  const label = page.locator('.label.concept:not(.on)').first();
  const name = (await label.textContent())!.trim();
  const at = await label.evaluate((el) => {
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top - 43 };
  });

  const misty = page.getByRole('button', { name: 'Misty' });
  const box = (await misty.boundingBox())!;
  const side = await misty.getAttribute('data-side');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(at.x, at.y, { steps: 12 });
  await expect(page.getByTestId('tune-hint-halo')).toBeVisible();
  await page.mouse.up();

  const card = page.getByTestId('concept-card');
  await expect(card.getByRole('heading', { name })).toBeVisible();
  await expect(misty).toHaveAttribute('data-side', side!);
  await expect(page.getByTestId('tune-hint-halo')).toHaveCount(0);
  await card.getByRole('button', { name: 'Close' }).click();
  await expect(card).toHaveCount(0);
  await expect(misty).toBeFocused();

  // A tap on the same drop selects it and opens no card.
  await page.mouse.click(at.x, at.y);
  await expect(page.locator('.chip.pick', { hasText: name })).toHaveAttribute('aria-pressed', 'true');
  await expect(card).toHaveCount(0);
  expect(errors).toEqual([]);
});
