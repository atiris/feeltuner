/**
 * The person's own cloud storage, used for the encrypted backup and its restore only; never
 * an exchange between people (that is the relay's job). Each provider keeps files in its
 * private app folder, so FeelTuner sees nothing else in the account.
 */

export type ProviderId = 'google' | 'dropbox' | 'onedrive';

export const PROVIDER_IDS: readonly ProviderId[] = ['google', 'dropbox', 'onedrive'];

export type StorageErrorKind = 'auth' | 'quota' | 'offline' | 'missing' | 'other';

export class StorageError extends Error {
  constructor(
    readonly kind: StorageErrorKind,
    message: string = kind,
  ) {
    super(message);
    this.name = 'StorageError';
  }
}

/** What a silent `restore` found: usable, usable after one tap, or never connected. */
export type RestoreState = 'ready' | 'needs-tap' | 'none';

export interface StorageProvider {
  readonly id: ProviderId;
  /** Interactive, from a tap: leaves the page for the provider's consent and comes back. */
  connect(returnTo: string): Promise<void>;
  /** Silent: whether a stored connection can be used now, refreshing it where the provider allows. */
  restore(): Promise<RestoreState>;
  /** Revokes the access where the provider offers it and forgets the tokens. */
  disconnect(): Promise<void>;
  /** The account's display name or e-mail, shown only on this device. */
  account(): Promise<string | undefined>;
  /** Throws `missing` when the file does not exist. */
  read(name: string): Promise<Uint8Array>;
  /** Creates or overwrites the file in the private app folder. */
  write(name: string, bytes: Uint8Array): Promise<void>;
  /** Removing a missing file is not an error. */
  remove(name: string): Promise<void>;
}

/** Turns a fetch failure into a `StorageError`: a network failure means `offline`. */
export async function send(fetcher: typeof fetch, url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetcher(url, init);
  } catch (e) {
    if (e instanceof StorageError) throw e;
    throw new StorageError('offline', e instanceof Error ? e.message : String(e));
  }
}

/** The error kind of a failed HTTP status; providers refine `quota` and `missing` from their bodies. */
export function statusKind(status: number): StorageErrorKind {
  if (status === 401) return 'auth';
  if (status === 404) return 'missing';
  if (status === 507) return 'quota';
  return 'other';
}

/** Copies the bytes into a fresh ArrayBuffer, the body type every fetch accepts. */
export function body(bytes: Uint8Array): ArrayBuffer {
  return bytes.slice().buffer;
}
