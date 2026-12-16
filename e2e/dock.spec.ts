import { expect, test } from './fixtures';

test('Misty rests centred, the menu button top right cascades the three places, a drag springs back', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  const misty = page.getByRole('button', { name: 'Misty' });
  const menu = page.getByRole('button', { name: 'Menu' });
  const { width } = page.viewportSize()!;
  const at = (await misty.boundingBox())!;
  expect(Math.abs(at.x + at.width / 2 - width / 2)).toBeLessThan(2);
  expect((await menu.boundingBox())!.x).toBeGreaterThan(width / 2);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  // The button opens the cascade, tapping outside closes it.
  await menu.click();
  await expect(menu).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('menuitem')).toHaveCount(3);
  await page.mouse.click(20, 400);
  await expect(menu).toHaveAttribute('aria-expanded', 'false');

  // Keyboard: Enter opens, arrows move, Escape closes.
  await menu.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem').first()).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Journal' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();

  // Choosing an item opens its view; the journal holds the city.
  await menu.click();
  await page.getByRole('menuitem', { name: 'Journal' }).click();
  await expect(page).toHaveURL(/#\/journal$/);
  await expect(page.getByRole('heading', { name: 'Journal' })).toBeVisible();
  await page.getByRole('tab', { name: 'City' }).click();
  await expect(page).toHaveURL(/#\/journal\/city$/);

  // A tap on Misty opens the composer; Escape closes it.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await misty.click();
  await expect(page.getByRole('dialog', { name: 'New entry' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);

  // A drag only wobbles him: let go anywhere, he springs back to the bottom centre.
  const box = (await misty.boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 120, from.y - 60, { steps: 6 });
  await page.mouse.move(60, from.y - 120, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(async () => {
      const b = (await misty.boundingBox())!;
      return Math.abs(Math.round(b.x + b.width / 2 - at.x - at.width / 2)) + Math.abs(Math.round(b.y + b.height / 2 - at.y - at.height / 2));
    })
    .toBe(0);
  expect(errors).toEqual([]);
});

test('the beads in Misty\'s row open search, filter and help', async ({ page }) => {
  await page.goto('/');
  const misty = (await page.getByRole('button', { name: 'Misty' }).boundingBox())!;
  const row = misty.y + misty.height / 2;
  for (const name of ['Find a feeling', 'Filter feelings', 'Help']) {
    const box = (await page.getByRole('button', { name, exact: true }).boundingBox())!;
    expect(Math.abs(box.y + box.height / 2 - row)).toBeLessThan(1);
    expect(box.width).toBe(44);
  }

  await page.getByRole('button', { name: 'Filter feelings' }).click();
  const dialog = page.getByRole('dialog', { name: 'New entry' });
  await expect(dialog.getByRole('tab', { name: 'Filter' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: 'Help', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: 'Find a feeling' }).click();
  await expect(dialog.getByRole('tab', { name: 'Questions' })).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);

  await page.getByRole('button', { name: 'Help', exact: true }).click();
  await expect(page).toHaveURL(/#\/help$/);
  await expect(page.getByRole('button', { name: 'Find a feeling' })).toHaveCount(0);
});

test('the profile page keeps a feature switched off hidden', async ({ page }) => {
  await page.goto('/#/me');
  await page.getByTestId('me-tuning').locator('summary').click();
  await page.getByRole('switch', { name: 'Sharing with a partner' }).click();
  await page.goto('/#/settings');
  await expect(page.getByTestId('fold-share')).toHaveCount(0);
  await page.goto('/#/me');
  await page.getByTestId('me-tuning').locator('summary').click();
  await page.getByRole('switch', { name: 'Sharing with a partner' }).click();
  await page.goto('/#/settings');
  await expect(page.getByTestId('fold-share')).toHaveCount(1);
});
