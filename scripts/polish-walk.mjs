// Screenshot walk of every view for the visual polish pass (plan 15).
// Usage: node scripts/polish-walk.mjs <baseUrl> <outDir>   (the app must already run)
import { mkdirSync } from 'node:fs';
import { chromium } from '@playwright/test';

const [base = 'http://127.0.0.1:5173', out = '.e2e/polish'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const ROUTES = ['', 'tune', 'log', 'body', 'journal', 'city', 'sandbox', 'settings', 'help', 'lab', 'intimate', 'people'];
const SIZES = [
  [390, 844],
  [360, 740],
];
const LOCALES = { en: 'en-US', sk: 'sk-SK' };

const browser = await chromium.launch();
const problems = [];

async function shoot(page, name) {
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${out}/${name}.png` });
}

for (const [lang, locale] of Object.entries(LOCALES)) {
  for (const [w, h] of SIZES) {
    const context = await browser.newContext({ locale, viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    const page = await context.newPage();
    page.on('pageerror', (e) => problems.push(`${lang} ${w}: ${e.message}`));
    await page.goto(base);
    await page.getByTestId('firstrun-skip').click();
    for (const r of ROUTES) {
      await page.goto(`${base}/#/${r}`);
      await shoot(page, `${lang}-${w}-${r || 'home'}`);
      // Long views: also the bottom, where the overflow hides.
      const tall = await page.evaluate(() => document.scrollingElement.scrollHeight > innerHeight + 40);
      if (tall) {
        await page.evaluate(() => scrollTo(0, document.scrollingElement.scrollHeight));
        await shoot(page, `${lang}-${w}-${r || 'home'}-end`);
      }
    }
    await page.goto(`${base}/#/`);
    await page.locator('button.drop').click();
    await shoot(page, `${lang}-${w}-dock-open`);
    await context.close();
  }
}

// Kids mode: the welcome's kid choice, then the home with the face drop.
for (const [lang, locale] of Object.entries(LOCALES)) {
  const context = await browser.newContext({ locale, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await page.goto(base);
  const welcome = page.getByRole('dialog');
  const next = lang === 'en' ? 'Next' : 'Ďalej';
  await welcome.getByRole('button', { name: next }).click();
  await welcome.getByRole('button', { name: next }).click();
  await shoot(page, `${lang}-390-kids-choice`);
  await welcome.getByRole('button', { name: lang === 'en' ? /A kid/ : /Pre dieťa/ }).click();
  for (let i = 0; i < 3; i++) {
    await welcome.getByRole('button', { name: next }).click();
    await shoot(page, `${lang}-390-kids-story-${i}`);
  }
  await page.getByTestId('firstrun-skip').click().catch(() => {});
  for (const r of ['', 'log', 'body', 'city']) {
    await page.goto(`${base}/#/${r}`);
    await shoot(page, `${lang}-390-kids-${r || 'home'}`);
  }
  await context.close();
}

await browser.close();
console.log(problems.length ? problems.join('\n') : 'no page errors');
