import { expect, test } from './fixtures';

test('the composer is the route #/new: Misty and N open it, back returns to where it came from', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Feelings' }).click();
  await expect(page).toHaveURL(/#\/new$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('New entry');
  await page.goBack();
  await expect(page).toHaveURL(/#\/$/);
  await expect(page.getByTestId('home-drops')).toBeVisible();

  await page.goto('/#/journal');
  await page.keyboard.press('n');
  await expect(page).toHaveURL(/#\/new$/);
  await page.getByTestId('home-link').click();
  await expect(page).toHaveURL(/#\/journal$/);

  // Home has no body entry; Misty's quick menu opens the body page, and the composer's old body address lands there too.
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByTestId('misty-menu').getByRole('button', { name: 'Body' }).click();
  await expect(page).toHaveURL(/#\/body$/);
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Body');
  await page.goto('/#/new/body');
  await expect(page).toHaveURL(/#\/body$/);
  expect(errors).toEqual([]);
});
