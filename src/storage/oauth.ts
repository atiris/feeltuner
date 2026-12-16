import { getDb, type Db } from '../data/db';
import { send, StorageError, type ProviderId, type RestoreState } from './provider';

/**
 * OAuth in the same window: the tap leaves for the provider's consent page, which returns to
 * the app's base URL with a code (PKCE) or a token in the fragment; `state` ties the answer to
 * the request this tab started. Tokens live in the device-wide IndexedDB store `storage` (one
 * connection per device owner, not per profile) and never enter a backup or an export.
 */

/** A connection's tokens, keyed by provider. */
export interface TokenRecord {
  provider: ProviderId;
  accessToken: string;
  /** Epoch ms after which the access token is no longer used. */
  expiresAt: number;
  refreshToken?: string;
  /** The account's display name or e-mail, cached once read. */
  account?: string;
}

/** The request this tab started, kept across the redirect in sessionStorage. */
export interface PendingAuth {
  provider: ProviderId;
  state: string;
  /** PKCE code verifier; absent for Google's token flow. */
  verifier?: string;
  /** The hash route the person left, restored after the redirect. */
  returnTo: string;
  redirectUri: string;
}

/** What the provider sent back on the redirect. */
export interface RedirectParams {
  state: string;
  code?: string;
  accessToken?: string;
  expiresIn?: number;
  error?: string;
}

const PENDING_KEY = 'feeltuner.oauth';
/** Tokens are renewed this long before they expire, so a request never starts with a dying one. */
const MARGIN_MS = 60_000;

const b64url = (bytes: Uint8Array): string =>
  btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

const random = (size: number): string => b64url(crypto.getRandomValues(new Uint8Array(size)));

/** A PKCE code verifier: 43 unreserved characters (RFC 7636). */
export const newVerifier = (): string => random(32);

/** The S256 code challenge of a verifier. */
export async function challengeOf(verifier: string): Promise<string> {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return b64url(new Uint8Array(hash));
}

/** Where every provider sends the person back: the app's base URL, registered with each provider. */
export const redirectUri = (): string => new URL(import.meta.env.BASE_URL, location.origin).href;

export interface BeginOptions {
  provider: ProviderId;
  authorizeUrl: string;
  params: Record<string, string>;
  pkce: boolean;
  returnTo: string;
  redirectUri: string;
}

/** Builds the consent URL and remembers the request; the caller navigates to the URL. */
export async function prepareAuth(opts: BeginOptions, store: Storage = sessionStorage): Promise<string> {
  const pending: PendingAuth = {
    provider: opts.provider,
    state: random(16),
    returnTo: opts.returnTo,
    redirectUri: opts.redirectUri,
  };
  const url = new URL(opts.authorizeUrl);
  for (const [k, v] of Object.entries(opts.params)) url.searchParams.set(k, v);
  url.searchParams.set('redirect_uri', opts.redirectUri);
  url.searchParams.set('state', pending.state);
  if (opts.pkce) {
    pending.verifier = newVerifier();
    url.searchParams.set('code_challenge', await challengeOf(pending.verifier));
    url.searchParams.set('code_challenge_method', 'S256');
  }
  store.setItem(PENDING_KEY, JSON.stringify(pending));
  return url.href;
}

/** Reads an OAuth answer from the URL the provider returned to; undefined when it is none. */
export function readRedirect(url: URL): RedirectParams | undefined {
  // Google's token flow answers in the fragment, the code flows in the query.
  const fragment = new URLSearchParams(url.hash.slice(1));
  const from = fragment.has('state') ? fragment : url.searchParams;
  const state = from.get('state');
  if (!state) return undefined;
  const expires = Number(from.get('expires_in'));
  return {
    state,
    code: from.get('code') ?? undefined,
    accessToken: from.get('access_token') ?? undefined,
    expiresIn: Number.isFinite(expires) && expires > 0 ? expires : undefined,
    error: from.get('error') ?? undefined,
  };
}

/**
 * Takes the pending request the answer belongs to, once. An answer whose `state` this tab
 * did not start, or a refused consent, is an `auth` error.
 */
export function takePending(params: RedirectParams, store: Storage = sessionStorage): PendingAuth {
  const raw = store.getItem(PENDING_KEY);
  const pending = raw ? (JSON.parse(raw) as PendingAuth) : undefined;
  // A foreign answer (such as a crafted `?state=` link) leaves the request in flight untouched.
  if (!pending || pending.state !== params.state) throw new StorageError('auth', 'state mismatch');
  store.removeItem(PENDING_KEY);
  if (params.error) throw new StorageError('auth', params.error);
  return pending;
}

/** Posts a form to a token endpoint; a refused grant is an `auth` error. */
export async function postToken(fetcher: typeof fetch, url: string, form: Record<string, string>): Promise<TokenAnswer> {
  const res = await send(fetcher, url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(form),
  });
  if (res.status === 400 || res.status === 401) throw new StorageError('auth', await res.text());
  if (!res.ok) throw new StorageError('other', `token ${res.status}`);
  return (await res.json()) as TokenAnswer;
}

export interface TokenAnswer {
  access_token: string;
  expires_in: number;
  refresh_token?: string;
  id_token?: string;
}

export const loadTokens = async (db: Db, id: ProviderId): Promise<TokenRecord | undefined> => db.get('storage', id);
export const saveTokens = async (db: Db, rec: TokenRecord): Promise<void> => void (await db.put('storage', rec));
export const forgetTokens = async (db: Db, id: ProviderId): Promise<void> => db.delete('storage', id);

export interface SessionDeps {
  db?: () => Promise<Db>;
  fetch?: typeof fetch;
  now?: () => number;
}

/** A provider's stored connection: hands out a live access token, renewing it when it can. */
export class TokenSession {
  readonly db: () => Promise<Db>;
  readonly fetch: typeof fetch;
  readonly now: () => number;

  constructor(
    readonly id: ProviderId,
    deps: SessionDeps,
    /** Renews an expired connection with its refresh token; absent when the provider gives none. */
    private readonly renew?: (rec: TokenRecord & { refreshToken: string }) => Promise<TokenRecord>,
  ) {
    this.db = deps.db ?? getDb;
    this.fetch = deps.fetch ?? ((...a) => fetch(...a));
    this.now = deps.now ?? Date.now;
  }

  load = async (): Promise<TokenRecord | undefined> => loadTokens(await this.db(), this.id);
  save = async (rec: TokenRecord): Promise<void> => saveTokens(await this.db(), rec);
  forget = async (): Promise<void> => forgetTokens(await this.db(), this.id);

  /** Stores a fresh token answer, keeping the refresh token and account when the answer has none. */
  async store(answer: TokenAnswer, before?: TokenRecord, account?: string): Promise<TokenRecord> {
    const rec: TokenRecord = {
      provider: this.id,
      accessToken: answer.access_token,
      expiresAt: this.now() + answer.expires_in * 1000,
      refreshToken: answer.refresh_token ?? before?.refreshToken,
      account: account ?? before?.account,
    };
    await this.save(rec);
    return rec;
  }

  private fresh = (rec: TokenRecord): boolean => rec.expiresAt - MARGIN_MS > this.now();

  /** A live access token, or `auth` when the connection needs a tap. */
  async token(): Promise<string> {
    const rec = await this.load();
    if (!rec) throw new StorageError('auth', 'not connected');
    if (this.fresh(rec)) return rec.accessToken;
    if (!this.renew || !rec.refreshToken) throw new StorageError('auth', 'expired');
    // One renewal at a time: a rotated refresh token must not be spent twice.
    this.renewing ??= this.renew({ ...rec, refreshToken: rec.refreshToken }).finally(() => (this.renewing = undefined));
    return (await this.renewing).accessToken;
  }

  private renewing?: Promise<TokenRecord>;

  /** The silent check behind `restore`; being offline while renewing is thrown, not a tap. */
  async state(): Promise<RestoreState> {
    if (!(await this.load())) return 'none';
    try {
      await this.token();
      return 'ready';
    } catch (e) {
      if (e instanceof StorageError && e.kind === 'auth') return 'needs-tap';
      throw e;
    }
  }
}
