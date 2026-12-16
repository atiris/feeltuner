import { Dropbox } from './dropbox';
import { FakeProvider } from './fake';
import { GoogleDrive } from './google';
import { OneDrive } from './onedrive';
import { readRedirect, redirectUri, takePending, type PendingAuth, type RedirectParams } from './oauth';
import { StorageError, type ProviderId, type StorageErrorKind, type StorageProvider } from './provider';

/** A provider that finishes its connection from the redirect it started. */
interface RedirectProvider extends StorageProvider {
  complete(params: RedirectParams, pending: PendingAuth): Promise<void>;
}

const env = import.meta.env;

/** Builds the real providers whose client id this build has; a provider without one is not offered. */
function real(): RedirectProvider[] {
  const uri = redirectUri();
  const all: RedirectProvider[] = [];
  if (env.VITE_GOOGLE_CLIENT_ID) all.push(new GoogleDrive({ clientId: env.VITE_GOOGLE_CLIENT_ID, redirectUri: uri }));
  if (env.VITE_DROPBOX_APP_KEY) all.push(new Dropbox({ appKey: env.VITE_DROPBOX_APP_KEY, redirectUri: uri }));
  if (env.VITE_ONEDRIVE_CLIENT_ID) all.push(new OneDrive({ clientId: env.VITE_ONEDRIVE_CLIENT_ID, redirectUri: uri }));
  return all;
}

let providers: StorageProvider[] | undefined;

/**
 * The providers this build offers, in a fixed order. With `VITE_STORAGE_FAKE=1` (unit and e2e
 * builds) every provider is the in-memory fake, kept in localStorage so a reload keeps it.
 */
export function storageProviders(): StorageProvider[] {
  providers ??=
    env.VITE_STORAGE_FAKE === '1'
      ? (['google', 'dropbox', 'onedrive'] as const).map((id) => new FakeProvider(id, localStorage))
      : real();
  return providers;
}

export const storageProvider = (id: ProviderId): StorageProvider | undefined =>
  storageProviders().find((p) => p.id === id);

export interface RedirectOutcome {
  /** The hash route the person left before the consent page; `#/` when unknown. */
  returnTo: string;
  provider?: ProviderId;
  error?: StorageErrorKind;
}

/**
 * Finishes a connection when the page is the provider's answer; called once at boot, before
 * the router reads the hash. Cleans the answer out of the URL and history either way.
 */
export async function finishRedirect(url = new URL(location.href), store: Storage = sessionStorage): Promise<RedirectOutcome | undefined> {
  const params = readRedirect(url);
  if (!params) return undefined;
  let outcome: RedirectOutcome = { returnTo: '#/' };
  try {
    const pending = takePending(params, store);
    outcome = { returnTo: pending.returnTo.startsWith('#/') ? pending.returnTo : '#/', provider: pending.provider };
    const target = storageProviders().find((p) => p.id === pending.provider);
    if (!target || !('complete' in target)) throw new StorageError('other', `no provider ${pending.provider}`);
    await (target as RedirectProvider).complete(params, pending);
  } catch (e) {
    outcome.error = e instanceof StorageError ? e.kind : 'other';
  }
  history.replaceState(null, '', `${url.origin}${url.pathname}${outcome.returnTo}`);
  return outcome;
}

export { StorageError, type ProviderId, type RestoreState, type StorageErrorKind, type StorageProvider } from './provider';
