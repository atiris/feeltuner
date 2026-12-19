import { expect, test } from './fixtures';

test('three finer feelings recorded grow a feeling and its siblings in simple mode', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  // The first log of a day earns a short reward moment; a tap ends it.
  await page.addLocatorHandler(page.getByTestId('reward-moment'), (moment) => moment.click());

  await page.goto('/#/me');
  await page.getByTestId('profile-mode').getByRole('button', { name: 'Simple' }).click();
  await page.goto('/#/');
  const drops = page.getByTestId('home-drops');
  const finer = drops.getByTestId('drill-finer');
  // A tap within the double-tap time on the same spot pours: wait it out.
  const mark = async (id: string): Promise<void> => {
    await drops.locator(`li button[data-concept="${id}"]`).click();
    await page.waitForTimeout(450);
  };

  // Only looking at the finer words counts nothing.
  await mark('sadness');
  await mark('dejection');
  await finer.click();
  await expect(drops.locator('li button[data-concept="emptiness"]')).toBeVisible();
  await expect(finer).toHaveCount(0);
  await drops.getByRole('button', { name: 'All', exact: true }).click();

  // Three finer feelings recorded below Dejection.
  for (const picked of ['emptiness', 'helplessness', 'despair']) {
    await mark('sadness');
    await mark('dejection');
    await expect(drops.locator('li button[data-concept]')).toHaveCount(0);
    await finer.click();
    await mark(picked);
    await drops.locator('button[data-marked]').click();
    await expect(page.getByRole('status')).toContainText('Logged');
    await page.getByRole('button', { name: 'Skip' }).click();
    await page.getByRole('button', { name: 'Skip' }).click();
    await expect(drops.locator('button[data-concept]')).toHaveCount(8);
  }

  // Grown: the feeling and its siblings open without the chip, also after a reload.
  await page.reload();
  await mark('sadness');
  await mark('loneliness');
  await expect(finer).toHaveCount(0);
  await expect(drops.locator('li button[data-concept="isolated"]')).toBeVisible();
  // A feeling elsewhere still asks first.
  await drops.getByRole('button', { name: 'All', exact: true }).click();
  await mark('fear');
  await mark('worry');
  await expect(finer).toBeVisible();

  expect(errors).toEqual([]);
});
