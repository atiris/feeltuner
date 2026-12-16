import { prepareAuth, TokenSession, type PendingAuth, type RedirectParams, type SessionDeps } from './oauth';
import { body, send, StorageError, statusKind, type StorageProvider } from './provider';

/**
 * Google Drive, scope `drive.appdata` only: files live in the hidden `appDataFolder`, which
 * neither the person's Drive nor other apps list. A browser-only app gets no refresh token, so
 * an expired connection (about hourly) needs a tap again. The token model runs as Google's
 * redirect flow (`response_type=token`) in the same window, without loading Google's script.
 */

const AUTHORIZE = 'https://accounts.google.com/o/oauth2/v2/auth';
const SCOPE = 'https://www.googleapis.com/auth/drive.appdata';
const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const REVOKE = 'https://oauth2.googleapis.com/revoke';

export interface GoogleOptions extends SessionDeps {
  clientId: string;
  redirectUri: string;
  navigate?: (url: string) => void;
}

export class GoogleDrive implements StorageProvider {
  readonly id = 'google';
  private readonly session: TokenSession;

  constructor(private readonly opts: GoogleOptions) {
    this.session = new TokenSession('google', opts);
  }

  async connect(returnTo: string): Promise<void> {
    const url = await prepareAuth({
      provider: 'google',
      authorizeUrl: AUTHORIZE,
      params: { client_id: this.opts.clientId, response_type: 'token', scope: SCOPE },
      pkce: false,
      returnTo,
      redirectUri: this.opts.redirectUri,
    });
    (this.opts.navigate ?? location.assign.bind(location))(url);
  }

  /** Stores the token Google returned in the fragment. */
  async complete(params: RedirectParams, _pending: PendingAuth): Promise<void> {
    if (!params.accessToken || !params.expiresIn) throw new StorageError('auth', 'no token');
    await this.session.store({ access_token: params.accessToken, expires_in: params.expiresIn });
  }

  restore = () => this.session.state();

  async disconnect(): Promise<void> {
    const rec = await this.session.load();
    await this.session.forget();
    if (!rec) return;
    // The revoke endpoint has no CORS: a simple form post reaches it, its answer stays opaque.
    await this.session
      .fetch(REVOKE, { method: 'POST', mode: 'no-cors', body: new URLSearchParams({ token: rec.accessToken }) })
      .catch(() => undefined);
  }

  async account(): Promise<string | undefined> {
    const rec = await this.session.load();
    if (!rec) return undefined;
    if (rec.account) return rec.account;
    const res = await this.call(`${API}/about?fields=user(displayName,emailAddress)`, {});
    const { user } = (await res.json()) as { user?: { displayName?: string; emailAddress?: string } };
    const account = user?.emailAddress ?? user?.displayName;
    if (account) await this.session.save({ ...(await this.session.load())!, account });
    return account;
  }

  async read(name: string): Promise<Uint8Array> {
    const id = await this.find(name);
    if (!id) throw new StorageError('missing', name);
    const res = await this.call(`${API}/files/${id}?alt=media`, {});
    return new Uint8Array(await res.arrayBuffer());
  }

  async write(name: string, bytes: Uint8Array): Promise<void> {
    const id = await this.find(name);
    if (id) {
      await this.call(`${UPLOAD}/files/${id}?uploadType=media`, { method: 'PATCH', body: body(bytes) });
      return;
    }
    const form = new FormData();
    form.append('metadata', new Blob([JSON.stringify({ name, parents: ['appDataFolder'] })], { type: 'application/json' }));
    form.append('file', new Blob([body(bytes)], { type: 'application/octet-stream' }));
    await this.call(`${UPLOAD}/files?uploadType=multipart&fields=id`, { method: 'POST', body: form });
  }

  async remove(name: string): Promise<void> {
    const id = await this.find(name);
    if (id) await this.call(`${API}/files/${id}`, { method: 'DELETE' }).catch(missingIsFine);
  }

  /** The file's id in the app folder; names are unique there because only `write` creates files. */
  private async find(name: string): Promise<string | undefined> {
    const q = encodeURIComponent(`name = '${name.replace(/['\\]/g, '\\$&')}'`);
    const res = await this.call(`${API}/files?spaces=appDataFolder&fields=files(id)&q=${q}`, {});
    const { files } = (await res.json()) as { files: { id: string }[] };
    return files[0]?.id;
  }

  private async call(url: string, init: RequestInit): Promise<Response> {
    const token = await this.session.token();
    const res = await send(this.session.fetch, url, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${token}` },
    });
    if (res.ok) return res;
    const text = await res.text();
    if (res.status === 403 && /storageQuotaExceeded/.test(text)) throw new StorageError('quota', text);
    throw new StorageError(statusKind(res.status), text);
  }
}

const missingIsFine = (e: unknown): void => {
  if (!(e instanceof StorageError && e.kind === 'missing')) throw e;
};
