import { expect, test } from '@playwright/test';

test('the drop opens the menu, navigates and switches hands by drag', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/');
  const drop = page.getByRole('button', { name: 'Menu' });
  await expect(drop).toHaveAttribute('data-side', 'right');
  await expect(drop).toHaveAttribute('aria-expanded', 'false');

  // Tap opens the menu, tapping outside reabsorbs it.
  await drop.click();
  await expect(drop).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('menuitem')).toHaveCount(6);
  await page.mouse.click(20, 120);
  await expect(drop).toHaveAttribute('aria-expanded', 'false');

  // Keyboard: Enter opens, arrows move, Escape closes.
  await drop.focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('menuitem', { name: 'Tune' })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Quick log' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(drop).toBeFocused();

  // Choosing a bud floods into the view.
  await drop.click();
  await page.getByRole('menuitem', { name: 'Journal' }).click();
  await expect(page).toHaveURL(/#\/journal$/);
  await expect(page.getByRole('heading', { name: 'Journal' })).toBeVisible();

  // Dragging past the middle docks the drop on the other side and remembers it.
  const box = (await drop.boundingBox())!;
  const from = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x - 120, from.y - 60, { steps: 6 });
  await page.mouse.move(60, from.y - 120, { steps: 8 });
  await page.mouse.up();
  await expect(drop).toHaveAttribute('data-side', 'left');
  await expect(drop).toHaveAttribute('aria-expanded', 'false');

  await page.reload();
  await expect(page.getByRole('button', { name: 'Menu' })).toHaveAttribute('data-side', 'left');
  expect(errors).toEqual([]);
});
