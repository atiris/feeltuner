import { expect, test, type Page } from '@playwright/test';

const L = {
  en: { yes: 'Yes', no: 'No', dk: "I don't know", save: 'Save', saveFeeling: 'Save feeling', saved: 'Saved', tag: 'What was it about?' },
  sk: { yes: 'Áno', no: 'Nie', dk: 'Neviem', save: 'Uložiť', saveFeeling: 'Uložiť pocit', saved: 'Uložené', tag: 'Čoho sa to týkalo?' },
} as const;

async function tuneToResult(page: Page, lang: 'en' | 'sk'): Promise<void> {
  const s = L[lang];
  await page.goto('/#/tune');
  // A don't-know shows the comparison first; back returns to the same question.
  await page.getByRole('button', { name: s.dk }).click();
  await expect(page.locator('.tune')).toHaveAttribute('data-phase', 'compare');
  await expect(page.locator('.card')).not.toHaveCount(0);
  await page.locator('.panel').getByRole('button').last().click();
  await expect(page.locator('.tune')).toHaveAttribute('data-phase', 'ask');
  for (let i = 0; i < 6 && (await page.locator('.tune').getAttribute('data-phase')) === 'ask'; i++) {
    await page.getByRole('button', { name: s.yes, exact: true }).click();
  }
  await expect(page.locator('.tune')).toHaveAttribute('data-phase', 'result');
}

for (const lang of ['en', 'sk'] as const) {
  test.describe(lang, () => {
    test.use({ locale: lang === 'sk' ? 'sk-SK' : 'en-US' });

  test(`tune a feeling and save it (${lang})`, async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    page.on('pageerror', (e) => errors.push(e.message));
    await page.emulateMedia({ reducedMotion: 'no-preference' });
    const s = L[lang];
    await tuneToResult(page, lang);

    // The first drop is chosen; its strength moves with the slider.
    const pick = page.locator('.chip.pick');
    await expect(pick.first()).toHaveAttribute('aria-pressed', 'true');
    await page.locator('.strength input').fill('5');
    await expect(page.locator('.strength')).toContainText('5/5');

    await page.locator('.chip.save').click();
    await page.getByLabel(s.tag).fill('a talk');
    await page.getByRole('button', { name: s.saveFeeling }).click();
    await expect(page.locator('.tune')).toHaveAttribute('data-phase', 'saved');
    await expect(page.getByRole('heading', { name: s.saved })).toBeVisible();

    const entries = await page.evaluate(
      () =>
        new Promise<{ feelings: { intensity: number }[]; tag: string; shareLevel: string }[]>((resolve, reject) => {
          const open = indexedDB.open('feeltuner');
          open.onerror = () => reject(open.error);
          open.onsuccess = () => {
            const all = open.result.transaction('entries').objectStore('entries').getAll();
            all.onsuccess = () => resolve(all.result);
          };
        }),
    );
    expect(entries).toHaveLength(1);
    expect(entries[0]!.feelings[0]!.intensity).toBe(5);
    expect(entries[0]!.tag).toBe('a talk');
    expect(entries[0]!.shareLevel).toBe('private');
    expect(errors).toEqual([]);
  });
  });
}
