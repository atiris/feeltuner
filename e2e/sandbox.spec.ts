import { expect, test } from './fixtures';

test('merge two drops in the sandbox and read the blend card', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/#/sandbox');
  const field = page.getByTestId('sandbox-field');
  await expect(field).toBeVisible();
  const box = (await field.boundingBox())!;

  // Drag two tray drops onto the same spot of the pool: they blend.
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  for (const id of ['joy', 'fear']) {
    const chip = page.locator(`[data-concept="${id}"]`);
    await chip.scrollIntoViewIfNeeded();
    const c = (await chip.boundingBox())!;
    await page.mouse.move(c.x + c.width / 2, c.y + c.height / 2);
    await page.mouse.down();
    await page.mouse.move(centre.x, centre.y, { steps: 8 });
    await page.mouse.up();
    await page.waitForTimeout(300);
  }

  const card = page.getByTestId('blend-card');
  await expect(card).toHaveCount(1);
  await expect(card).toContainText('Stage fright');
  await expect(card).toContainText('fearing it at the same time');

  // Logging opens the save sheet and writes one entry with the curated blend.
  await card.getByRole('button', { name: 'Log this' }).click();
  await page.getByRole('button', { name: 'Save feeling' }).click();
  await expect(page.getByTestId('sandbox')).toBeVisible();
  const entries = await page.evaluate(
    () =>
      new Promise<{ blendId?: string; feelings: unknown[] }[]>((resolve, reject) => {
        const open = indexedDB.open('feeltuner');
        open.onerror = () => reject(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction('entries').objectStore('entries').getAll();
          all.onsuccess = () => resolve(all.result);
        };
      }),
  );
  expect(entries).toHaveLength(1);
  expect(entries[0]!.blendId).toBe('stage_fright');
  expect(errors).toEqual([]);
});
