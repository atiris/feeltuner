/** The browser's own install prompt, kept until the person asks for it in Settings. */
interface InstallPrompt extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const state = $state<{ prompt: InstallPrompt | null; installed: boolean }>({ prompt: null, installed: false });

export const isStandalone = (): boolean =>
  matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;

/** Listens from the start: the browser fires the event once, long before Settings opens. */
export function initInstall(): void {
  addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    state.prompt = e as InstallPrompt;
  });
  addEventListener('appinstalled', () => {
    state.prompt = null;
    state.installed = true;
  });
}

export const canPrompt = (): boolean => state.prompt !== null;
export const installedNow = (): boolean => state.installed || isStandalone();
/** iPhone and iPad: no prompt exists, installing is Share, then Add to Home Screen. */
export const isIos = (): boolean => /iphone|ipad|ipod/i.test(navigator.userAgent);

export async function promptInstall(): Promise<void> {
  const p = state.prompt;
  if (!p) return;
  state.prompt = null;
  await p.prompt();
  await p.userChoice;
}
