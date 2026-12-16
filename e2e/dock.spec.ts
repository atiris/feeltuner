import { expect, test } from './fixtures';

test('the menu button cascades the three places; Misty opens the composer and switches hands by drag', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  const misty = page.getByRole('button', { name: 'Misty' });
  const menu = page.getByRole('button', { name: 'Menu' });
  await expect(misty).toHaveAttribute('data-side', 'right');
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

  // Dragging past the middle docks Misty and the menu button on the other side and remembers it.
  const box = (await misty.boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 120, from.y - 60, { steps: 6 });
  await page.mouse.move(60, from.y - 120, { steps: 8 });
  await page.mouse.up();
  await expect(misty).toHaveAttribute('data-side', 'left');
  expect((await menu.boundingBox())!.x).toBeLessThan(100);

  await page.reload();
  await expect(page.getByRole('button', { name: 'Misty' })).toHaveAttribute('data-side', 'left');
  expect(errors).toEqual([]);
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
