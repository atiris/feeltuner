import { postToken, prepareAuth, TokenSession, type PendingAuth, type RedirectParams, type SessionDeps } from './oauth';
import { body, send, StorageError, statusKind, type StorageProvider } from './provider';

/**
 * Dropbox, an app with "App folder" access and the permissions `files.content.read` and
 * `files.content.write`: paths are relative to `Apps/<app name>`. PKCE with an offline
 * refresh token, renewed in the client without a secret.
 */

const AUTHORIZE = 'https://www.dropbox.com/oauth2/authorize';
const TOKEN = 'https://api.dropboxapi.com/oauth2/token';
const API = 'https://api.dropboxapi.com/2';
const CONTENT = 'https://content.dropboxapi.com/2';

export interface DropboxOptions extends SessionDeps {
  appKey: string;
  redirectUri: string;
  navigate?: (url: string) => void;
}

/** The `Dropbox-API-Arg` header value: JSON with every non-ASCII character escaped, as HTTP headers need. */
const apiArg = (arg: object): string =>
  JSON.stringify(arg).replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);

export class Dropbox implements StorageProvider {
  readonly id = 'dropbox';
  private readonly session: TokenSession;

  constructor(private readonly opts: DropboxOptions) {
    this.session = new TokenSession('dropbox', opts, async (rec) =>
      this.session.store(
        await postToken(this.session.fetch, TOKEN, {
          grant_type: 'refresh_token',
          refresh_token: rec.refreshToken,
          client_id: opts.appKey,
        }),
        rec,
      ),
    );
  }

  async connect(returnTo: string): Promise<void> {
    const url = await prepareAuth({
      provider: 'dropbox',
      authorizeUrl: AUTHORIZE,
      params: { client_id: this.opts.appKey, response_type: 'code', token_access_type: 'offline' },
      pkce: true,
      returnTo,
      redirectUri: this.opts.redirectUri,
    });
    (this.opts.navigate ?? location.assign.bind(location))(url);
  }

  async complete(params: RedirectParams, pending: PendingAuth): Promise<void> {
    if (!params.code || !pending.verifier) throw new StorageError('auth', 'no code');
    const answer = await postToken(this.session.fetch, TOKEN, {
      grant_type: 'authorization_code',
      code: params.code,
      client_id: this.opts.appKey,
      code_verifier: pending.verifier,
      redirect_uri: pending.redirectUri,
    });
    await this.session.store(answer);
  }

  restore = () => this.session.state();

  async disconnect(): Promise<void> {
    // Revoking needs a live token: renew an expired one first, so the refresh grant dies too.
    const token = await this.session.token().catch(() => undefined);
    await this.session.forget();
    if (token) {
      await send(this.session.fetch, `${API}/auth/token/revoke`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => undefined);
    }
  }

  async account(): Promise<string | undefined> {
    const rec = await this.session.load();
    if (!rec) return undefined;
    if (rec.account) return rec.account;
    const res = await this.call(`${API}/users/get_current_account`, { method: 'POST' });
    const me = (await res.json()) as { email?: string; name?: { display_name?: string } };
    const account = me.email ?? me.name?.display_name;
    if (account) await this.session.save({ ...(await this.session.load())!, account });
    return account;
  }

  async read(name: string): Promise<Uint8Array> {
    const res = await this.call(`${CONTENT}/files/download`, {
      method: 'POST',
      headers: { 'Dropbox-API-Arg': apiArg({ path: `/${name}` }) },
    });
    return new Uint8Array(await res.arrayBuffer());
  }

  async write(name: string, bytes: Uint8Array): Promise<void> {
    await this.call(`${CONTENT}/files/upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'Dropbox-API-Arg': apiArg({ path: `/${name}`, mode: 'overwrite', mute: true }),
      },
      body: body(bytes),
    });
  }

  async remove(name: string): Promise<void> {
    await this.call(`${API}/files/delete_v2`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ path: `/${name}` }),
    }).catch((e: unknown) => {
      if (!(e instanceof StorageError && e.kind === 'missing')) throw e;
    });
  }

  private async call(url: string, init: RequestInit): Promise<Response> {
    const token = await this.session.token();
    const res = await send(this.session.fetch, url, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${token}` },
    });
    if (res.ok) return res;
    const text = await res.text();
    // Endpoint errors come as 409 with a summary such as "path/not_found/.." or "path/insufficient_space/..".
    if (res.status === 409) {
      if (/not_found/.test(text)) throw new StorageError('missing', text);
      if (/insufficient_space/.test(text)) throw new StorageError('quota', text);
    }
    throw new StorageError(statusKind(res.status), text);
  }
}
