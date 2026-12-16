import { expect, gotoMe, test, type Page } from './fixtures';

async function pin(page: Page, digits: string): Promise<void> {
  for (const d of digits) await page.getByTestId('pin-pad').getByRole('button', { name: d, exact: true }).click();
}

/** A recognition that keeps `processLocally` and has the language pack: the test speaks through it. */
function fakeLocalSpeech(): void {
  class FakeRecognition {
    lang = '';
    continuous = false;
    interimResults = false;
    onresult: ((e: unknown) => void) | null = null;
    onerror: (() => void) | null = null;
    onend: (() => void) | null = null;
    #local = false;
    get processLocally(): boolean {
      return this.#local;
    }
    set processLocally(v: boolean) {
      this.#local = v;
    }
    static async available(): Promise<string> {
      return 'available';
    }
    static async install(): Promise<boolean> {
      return true;
    }
    start(): void {
      (window as unknown as { speak: (text: string, isFinal: boolean) => void }).speak = (text, isFinal) =>
        this.onresult?.({ resultIndex: 0, results: [Object.assign([{ transcript: text }], { isFinal })] });
    }
    stop(): void {
      this.onend?.();
    }
    abort(): void {
      this.onend?.();
    }
  }
  Object.assign(window, { SpeechRecognition: FakeRecognition });
  delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
}

function noSpeech(): void {
  delete (window as { SpeechRecognition?: unknown }).SpeechRecognition;
  delete (window as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition;
}

test('a diary page is sealed, survives a lock, is found by a word, and takes on-device dictation', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(fakeLocalSpeech);
  await page.clock.install();

  await gotoMe(page);
  await page.getByRole('button', { name: 'Set a PIN' }).click();
  await pin(page, '1234');
  await pin(page, '1234');

  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByRole('dialog', { name: 'New entry' }).locator('[data-kind="diary"]').click();
  const sheet = page.getByRole('dialog', { name: 'Diary page' });
  const text = sheet.locator('[data-role="diary-text"]');
  await text.fill('Quiet morning at the harbour.');

  // Dictation: interim words greyed, the final phrase inserted at the caret.
  await sheet.locator('[data-role="diary-mic"]').click();
  await expect(sheet.locator('[data-role="diary-mic"]')).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => (window as unknown as { speak: (t: string, f: boolean) => void }).speak('gulls over', false));
  await expect(sheet.locator('[data-role="diary-interim"]')).toHaveText('gulls over');
  await page.evaluate(() => (window as unknown as { speak: (t: string, f: boolean) => void }).speak('gulls over the water', true));
  await expect(text).toHaveValue('Quiet morning at the harbour. gulls over the water');
  await sheet.locator('[data-role="diary-mic"]').click();

  await sheet.locator('[data-role="diary-close"]').click();
  await expect(sheet).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'New entry' })).toHaveCount(0);

  await page.goto('/#/journal');
  const diary = page.getByTestId('journal-diary');
  await expect(diary.locator('[data-page]')).toContainText('Quiet morning at the harbour.');

  // Left alone, the profile locks; the PIN opens it and the search finds the page by a word.
  await page.clock.fastForward('10:00');
  await expect(page.getByTestId('pin-pad')).toBeVisible();
  await expect(page.getByText('Quiet morning')).toHaveCount(0);
  await pin(page, '1234');
  await page.getByTestId('journal-search').fill('gulls');
  await expect(page.getByTestId('journal-diary').locator('[data-page]')).toHaveCount(1);
  await page.getByTestId('journal-search').fill('mountains');
  await expect(page.getByTestId('journal-diary')).toHaveCount(0);

  expect(errors).toEqual([]);
});

test('without on-device speech recognition the diary shows no mic, only the keyboard hint', async ({ page }) => {
  await page.addInitScript(noSpeech);
  await page.goto('/#/');
  await page.getByRole('button', { name: 'Misty' }).click();
  await page.getByRole('dialog', { name: 'New entry' }).locator('[data-kind="diary"]').click();
  const sheet = page.getByRole('dialog', { name: 'Diary page' });
  await expect(sheet.locator('[data-role="diary-keyboard"]')).toBeVisible();
  await expect(sheet.locator('[data-role="diary-mic"]')).toHaveCount(0);
  // No PIN on this profile: the diary says once that it is stored unencrypted.
  await expect(sheet.locator('[data-role="diary-plain"]')).toBeVisible();
});
