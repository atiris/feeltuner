import { getDb, getSetting, setSetting } from '../data/db';

/** The person's choice per device (themes.md): Light is the default, Auto follows the system. */
export type ThemeSetting = 'light' | 'auto' | 'dark';
export type ContrastSetting = 'standard' | 'high';
export type Theme = 'light' | 'dark';
export type Contrast = 'standard' | 'high';

export interface Look {
  theme: Theme;
  contrast: Contrast;
}

/** The first-paint colour per theme: `--bg` in theme.css, the boot style and the browser bar. */
export const THEME_COLOR: Record<Theme, string> = { light: '#f7f0e2', dark: '#17182f' };

/** localStorage mirror read by the inline script in index.html before the first paint. */
export const LOOK_KEY = 'ft-look';

const DARK = '(prefers-color-scheme: dark)';
const MORE = '(prefers-contrast: more)';

/**
 * Auto follows the system's scheme; the system's "more contrast" only raises the contrast,
 * and only while the theme is Auto. A theme picked by hand leaves contrast to the switch.
 */
export function resolveLook(
  themeSetting: ThemeSetting,
  contrastSetting: ContrastSetting,
  system: { dark: boolean; more: boolean },
): Look {
  const auto = themeSetting === 'auto';
  return {
    theme: auto ? (system.dark ? 'dark' : 'light') : themeSetting,
    contrast: contrastSetting === 'high' || (auto && system.more) ? 'high' : 'standard',
  };
}

export const look = $state<{ themeSetting: ThemeSetting; contrastSetting: ContrastSetting } & Look>({
  themeSetting: 'light',
  contrastSetting: 'standard',
  theme: 'light',
  contrast: 'standard',
});

const listeners = new Set<(l: Look) => void>();

/** Called with the resolved look on every change (the WebGL background repaints its palette). */
export function themeChanged(fn: (l: Look) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

const isThemeSetting = (v: unknown): v is ThemeSetting => v === 'light' || v === 'auto' || v === 'dark';
const isContrastSetting = (v: unknown): v is ContrastSetting => v === 'standard' || v === 'high';

function apply(): void {
  const next = resolveLook(look.themeSetting, look.contrastSetting, {
    dark: matchMedia(DARK).matches,
    more: matchMedia(MORE).matches,
  });
  const root = document.documentElement;
  root.dataset.theme = next.theme;
  root.dataset.contrast = next.contrast;
  root.style.colorScheme = next.theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[next.theme]);
  try {
    localStorage.setItem(LOOK_KEY, JSON.stringify({ theme: look.themeSetting, contrast: look.contrastSetting }));
  } catch {
    // No mirror: the next start may paint light for a moment before the stored look applies.
  }
  const changed = next.theme !== look.theme || next.contrast !== look.contrast;
  look.theme = next.theme;
  look.contrast = next.contrast;
  if (changed) listeners.forEach((fn) => fn(next));
}

/** Reads the stored settings (IndexedDB is the source of truth) and follows the system live. */
export async function initTheme(): Promise<void> {
  try {
    const db = await getDb();
    const [theme, contrast] = await Promise.all([getSetting(db, 'theme'), getSetting(db, 'contrast')]);
    if (isThemeSetting(theme)) look.themeSetting = theme;
    if (isContrastSetting(contrast)) look.contrastSetting = contrast;
  } catch {
    // Not readable: the defaults hold.
  }
  matchMedia(DARK).addEventListener('change', apply);
  matchMedia(MORE).addEventListener('change', apply);
  apply();
}

async function store(key: string, value: string): Promise<void> {
  try {
    await setSetting(await getDb(), key, value);
  } catch {
    // Not stored: the choice holds until the page closes.
  }
}

export async function setTheme(setting: ThemeSetting): Promise<void> {
  look.themeSetting = setting;
  apply();
  await store('theme', setting);
}

export async function setContrast(setting: ContrastSetting): Promise<void> {
  look.contrastSetting = setting;
  apply();
  await store('contrast', setting);
}
