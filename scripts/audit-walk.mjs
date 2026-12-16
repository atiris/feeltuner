// Newcomer audit walk (plan 17b): screenshots plus per-view metrics at 390x844 in EN,
// SK and kids mode. Usage: node scripts/audit-walk.mjs <baseUrl> <outDir>
// (the app must already run). Writes <outDir>/*.png and <outDir>/metrics.json.
import { mkdirSync, writeFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { chromium } from '@playwright/test';

const [base = 'http://127.0.0.1:5173', out = '.e2e/play/before'] = process.argv.slice(2);
mkdirSync(out, { recursive: true });

const ROUTES = ['', 'tune', 'log', 'body', 'journal', 'city', 'sandbox', 'settings', 'help', 'people'];
const KID_ROUTES = ['', 'log', 'body', 'city'];
const LOCALES = { en: 'en-US', sk: 'sk-SK' };
const metrics = {};

/** Measured in the page: choices on the first screen, small and long text, page height. */
function measure() {
  const vh = innerHeight;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.opacity !== '0';
  };
  const inView = (el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < vh;
  };
  const controls = [...document.querySelectorAll('button, a[href], input, select, textarea, [role=button], [role=tab], [role=slider]')].filter(
    (el) => visible(el) && !el.closest('[inert], [aria-hidden=true]'),
  );
  const small = new Map();
  const long = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!visible(el) || el.closest('[aria-hidden=true]')) continue;
    const own = [...el.childNodes].filter((n) => n.nodeType === 3).map((n) => n.textContent.trim()).join(' ').trim();
    if (!own) continue;
    const px = parseFloat(getComputedStyle(el).fontSize);
    if (px < 16) {
      const key = `${px}px`;
      const list = small.get(key) ?? [];
      if (list.length < 6) list.push(own.slice(0, 40));
      small.set(key, list);
    }
    if (own.length > 160) long.push(`${own.length}: ${own.slice(0, 60)}`);
  }
  return {
    choicesInView: controls.filter(inView).length,
    choicesTotal: controls.length,
    screens: Math.round((document.scrollingElement.scrollHeight / vh) * 10) / 10,
    smallText: Object.fromEntries(small),
    longText: long.slice(0, 8),
  };
}

async function record(page, name) {
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${out}/${name}.png` });
  const m = await page.evaluate(measure);
  const axe = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
  m.contrast = axe.violations.flatMap((v) => v.nodes.map((n) => n.target.join(' ') + ' ' + (n.any[0]?.message ?? '').slice(0, 90)));
  m.contrastUnsure = axe.incomplete.reduce((n, v) => n + v.nodes.length, 0);
  metrics[name] = m;
}

const browser = await chromium.launch();
const problems = [];
const ctx = (locale) =>
  browser.newContext({ locale, viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });

for (const [lang, locale] of Object.entries(LOCALES)) {
  const context = await ctx(locale);
  const page = await context.newPage();
  page.on('pageerror', (e) => problems.push(`${lang}: ${e.message}`));
  await page.goto(base);
  await record(page, `${lang}-firstrun`);
  await page.getByTestId('firstrun-skip').click();
  for (const r of ROUTES) {
    await page.goto(`${base}/#/${r}`);
    await record(page, `${lang}-${r || 'home'}`);
  }
  await page.goto(`${base}/#/`);
  await page.locator('button.drop').click();
  await record(page, `${lang}-dock-open`);
  await context.close();
}

for (const [lang, locale] of Object.entries(LOCALES)) {
  const context = await ctx(locale);
  const page = await context.newPage();
  await page.goto(base);
  const welcome = page.getByRole('dialog');
  const next = lang === 'en' ? 'Next' : 'Ďalej';
  await welcome.getByRole('button', { name: next }).click();
  await welcome.getByRole('button', { name: next }).click();
  await record(page, `${lang}-kids-choice`);
  await welcome.getByRole('button', { name: lang === 'en' ? /A kid/ : /Pre dieťa/ }).click();
  for (let i = 0; i < 3; i++) await welcome.getByRole('button', { name: next }).click();
  await page.getByTestId('firstrun-skip').click().catch(() => {});
  for (const r of KID_ROUTES) {
    await page.goto(`${base}/#/${r}`);
    await record(page, `${lang}-kids-${r || 'home'}`);
  }
  await context.close();
}

await browser.close();
writeFileSync(`${out}/metrics.json`, JSON.stringify(metrics, null, 1));
console.log(problems.length ? problems.join('\n') : 'no page errors');
