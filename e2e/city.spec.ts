import { expect, test, type Page } from './fixtures';

const DAY = 86_400_000;

/** Three months of fictional entries: storm, then lowlands, then harbor and bright days. */
async function seed(page: Page): Promise<void> {
  await page.goto('/');
  await page.evaluate(async (day) => {
    const phases: [number, string[], string][] = [
      [30, ['anger', 'worry'], 'work'],
      [30, ['sadness', 'loneliness'], 'home'],
      [30, ['calm', 'relief', 'joy'], 'friends'],
    ];
    const start = Date.now() - 90 * day;
    const entries: unknown[] = [];
    let n = 0;
    for (const [days, concepts, tag] of phases) {
      for (let i = 0; i < days; i++, n++) {
        entries.push({
          id: `seed-${n}`,
          profileId: 'default',
          time: start + n * day + 9 * 3_600_000,
          kind: 'mind',
          feelings: [{ conceptId: concepts[n % concepts.length]!, intensity: 2 + (n % 4) }],
          bodyStates: [],
          body: [],
          tag,
          areas: [tag],
          note: '',
          shareLevel: 'private',
        });
      }
    }
    const db = await new Promise<IDBDatabase>((ok, fail) => {
      const req = indexedDB.open('feeltuner');
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
    const tx = db.transaction('entries', 'readwrite');
    for (const e of entries) tx.objectStore('entries').put(e);
    await new Promise((ok) => (tx.oncomplete = ok));
    db.close();
  }, DAY);
}

test('the city shows where I live, moves along the scrubber and lists patterns', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });

  // Empty city invites instead of nagging.
  await page.goto('/#/journal/city');
  await expect(page.getByRole('button', { name: 'Log a feeling' })).toBeVisible();

  await seed(page);
  await page.goto('/#/journal/city');
  await page.reload();
  await expect(page.locator('.spot')).toHaveCount(6);
  await expect(page.getByTestId('city-me')).toBeVisible();
  await expect(page.getByTestId('city-light').first()).toBeVisible();
  const now = await page.getByTestId('city-here').textContent();
  expect(now).toBe('Harbor');

  // The scrubber walks back to the start: the drop is in another district.
  await page.getByRole('slider', { name: 'Time in your city' }).press('Home');
  await expect(page.getByTestId('city-here')).not.toHaveText(now!);

  // A district opens with its description and what-now.
  await page.locator('.spot[data-district="storm"]').click();
  await expect(page.getByRole('dialog')).toContainText('What now');
  await expect(page.getByTestId('time-here')).toContainText('days here');
  await page.getByRole('button', { name: 'Close' }).last().click();

  await page.getByRole('tab', { name: 'Patterns' }).click();
  await expect(page.getByTestId('stats-shares')).toBeVisible();
  await expect(page.getByTestId('stats-notice')).toContainText(' of ');
  await expect(page.getByTestId('stats-table')).toContainText(' of ');

  expect(errors).toEqual([]);
});
