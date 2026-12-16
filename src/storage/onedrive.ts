import { postToken, prepareAuth, TokenSession, type PendingAuth, type RedirectParams, type SessionDeps } from './oauth';
import { body, send, StorageError, statusKind, type StorageProvider } from './provider';

/**
 * OneDrive through the Microsoft identity platform (`common` tenant: personal and work
 * accounts), registered as a single-page application. Scope `Files.ReadWrite.AppFolder`
 * reaches only `Apps/<app name>`; `openid profile` only name the account in the ID token.
 * SPA refresh tokens rotate on use and end 24 h after the interactive sign-in.
 */

const AUTHORITY = 'https://login.microsoftonline.com/common/oauth2/v2.0';
const SCOPE = 'openid profile offline_access Files.ReadWrite.AppFolder';
const ROOT = 'https://graph.microsoft.com/v1.0/me/drive/special/approot';

export interface OneDriveOptions extends SessionDeps {
  clientId: string;
  redirectUri: string;
  navigate?: (url: string) => void;
}

/** The account named in an ID token; it came straight from the token endpoint and is only shown locally. */
function accountOf(idToken: string | undefined): string | undefined {
  const payload = idToken?.split('.')[1];
  if (!payload) return undefined;
  try {
    const json = atob(payload.replace(/-/g, '+').replace(/_/g, '/'));
    const claims = JSON.parse(new TextDecoder().decode(Uint8Array.from(json, (c) => c.charCodeAt(0)))) as Record<string, unknown>;
    const name = claims.email ?? claims.preferred_username ?? claims.name;
    return typeof name === 'string' ? name : undefined;
  } catch {
    return undefined; // An unreadable name never costs the connection.
  }
}

const item = (name: string): string => `${ROOT}:/${encodeURIComponent(name)}`;

export class OneDrive implements StorageProvider {
  readonly id = 'onedrive';
  private readonly session: TokenSession;

  constructor(private readonly opts: OneDriveOptions) {
    this.session = new TokenSession('onedrive', opts, async (rec) =>
      this.session.store(
        await postToken(this.session.fetch, `${AUTHORITY}/token`, {
          grant_type: 'refresh_token',
          refresh_token: rec.refreshToken,
          client_id: opts.clientId,
          scope: SCOPE,
        }),
        rec,
      ),
    );
  }

  async connect(returnTo: string): Promise<void> {
    const url = await prepareAuth({
      provider: 'onedrive',
      authorizeUrl: `${AUTHORITY}/authorize`,
      params: { client_id: this.opts.clientId, response_type: 'code', response_mode: 'query', scope: SCOPE },
      pkce: true,
      returnTo,
      redirectUri: this.opts.redirectUri,
    });
    (this.opts.navigate ?? location.assign.bind(location))(url);
  }

  async complete(params: RedirectParams, pending: PendingAuth): Promise<void> {
    if (!params.code || !pending.verifier) throw new StorageError('auth', 'no code');
    const answer = await postToken(this.session.fetch, `${AUTHORITY}/token`, {
      grant_type: 'authorization_code',
      code: params.code,
      client_id: this.opts.clientId,
      code_verifier: pending.verifier,
      redirect_uri: pending.redirectUri,
      scope: SCOPE,
    });
    await this.session.store(answer, undefined, accountOf(answer.id_token));
  }

  restore = () => this.session.state();

  /** Microsoft offers a browser app no revoke: the tokens are forgotten and die on their own. */
  disconnect = () => this.session.forget();

  account = async (): Promise<string | undefined> => (await this.session.load())?.account;

  async read(name: string): Promise<Uint8Array> {
    // `.../content` answers with a redirect a CORS request cannot follow: fetch the pre-signed URL instead.
    const meta = (await (await this.call(item(name), {})).json()) as { '@microsoft.graph.downloadUrl'?: string };
    const url = meta['@microsoft.graph.downloadUrl'];
    if (!url) throw new StorageError('other', 'no download URL');
    const res = await send(this.session.fetch, url, {});
    if (!res.ok) throw new StorageError(statusKind(res.status), `download ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  }

  /** A simple upload, which replaces the file; it takes up to 250 MB. */
  async write(name: string, bytes: Uint8Array): Promise<void> {
    await this.call(`${item(name)}:/content`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/octet-stream' },
      body: body(bytes),
    });
  }

  async remove(name: string): Promise<void> {
    await this.call(item(name), { method: 'DELETE' }).catch((e: unknown) => {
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
    if (/quotaLimitReached|insufficientStorage/.test(text)) throw new StorageError('quota', text);
    throw new StorageError(statusKind(res.status), text);
  }
}
