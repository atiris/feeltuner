import { getDb, getSetting, setSetting } from '../data/db';
import type { SyncAdapter } from '../sync/adapter';
import { DEFAULT_RELAY_URL, cleanRelayUrl } from '../sync/crypto';
import { signInRelayBackup, stopRelayBackup, type LoginFailure } from '../sync/relay-backup';
import { LocalAdapter } from '../sync/local-adapter';
import { RelayAdapter } from '../sync/relay';

const KEY = 'relay';

interface RelayConfig {
  enabled: boolean;
  url: string;
}

/** The opt-in relay server: off until the person turns it on and gives an address. */
export const relayConfig = $state<RelayConfig>({ enabled: false, url: '' });

const local = new LocalAdapter();
let relayAdapter: RelayAdapter | null = null;

export async function loadRelay(): Promise<void> {
  const saved = await getSetting<RelayConfig>(await getDb(), KEY);
  if (saved) Object.assign(relayConfig, saved);
}

/** Saves the config; an address that is no valid relay URL turns it off. Returns the clean address, or null. */
export async function saveRelay(enabled: boolean, url: string): Promise<string | null> {
  const clean = cleanRelayUrl(url);
  relayConfig.url = clean ?? url.trim();
  relayConfig.enabled = enabled && clean !== null;
  await setSetting(await getDb(), KEY, { enabled: relayConfig.enabled, url: relayConfig.url });
  return clean;
}

/** Signs this device in to an account made on the account portal; sharing and notifications then go through the same relay. */
export async function signInAccount(name: string, password: string): Promise<'on' | LoginFailure['reason']> {
  const result = await signInRelayBackup(DEFAULT_RELAY_URL, name, password);
  if (result === 'on') await saveRelay(true, DEFAULT_RELAY_URL);
  return result;
}

/** Back to local mode: the backup stops, the account's keys are forgotten and the relay turns off; the account stays on the server. */
export async function signOutAccount(): Promise<void> {
  await stopRelayBackup();
  await saveRelay(false, relayConfig.url);
}

/** The adapter the app uses: the relay when it is on, else QR and files. */
export function adapter(): SyncAdapter {
  const url = relayConfig.enabled ? cleanRelayUrl(relayConfig.url) : null;
  if (!url) return local;
  if (relayAdapter?.url !== url) relayAdapter = new RelayAdapter(url);
  return relayAdapter;
}

/** The relay adapter itself, for what only it can do (push); null when the relay is off. */
export function relayOrNull(): RelayAdapter | null {
  return adapter() instanceof RelayAdapter ? relayAdapter : null;
}
