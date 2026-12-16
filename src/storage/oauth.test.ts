import { describe, expect, it } from 'vitest';
import { memoryBacking } from './fake';
import { challengeOf, newVerifier, prepareAuth, readRedirect, takePending } from './oauth';
import { StorageError } from './provider';

const store = (): Storage => memoryBacking() as Storage;

const begin = (s: Storage, pkce = true) =>
  prepareAuth(
    {
      provider: 'dropbox',
      authorizeUrl: 'https://auth.example.test/authorize',
      params: { client_id: 'app', response_type: 'code' },
      pkce,
      returnTo: '#/settings',
      redirectUri: 'https://app.example.test/',
    },
    s,
  );

describe('PKCE', () => {
  it('derives the S256 challenge of RFC 7636', async () => {
    expect(await challengeOf('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).toBe('E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM');
  });

  it('makes fresh 43-character unreserved verifiers', () => {
    const a = newVerifier();
    expect(a).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(newVerifier()).not.toBe(a);
  });

  it('puts the challenge of the remembered verifier into the consent URL', async () => {
    const s = store();
    const url = new URL(await begin(s));
    expect(url.searchParams.get('client_id')).toBe('app');
    expect(url.searchParams.get('redirect_uri')).toBe('https://app.example.test/');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    const state = url.searchParams.get('state')!;
    const pending = takePending({ state, code: 'c' }, s);
    expect(pending).toMatchObject({ provider: 'dropbox', returnTo: '#/settings' });
    expect(url.searchParams.get('code_challenge')).toBe(await challengeOf(pending.verifier!));
  });

  it('sends no challenge in the token flow', async () => {
    const url = new URL(await begin(store(), false));
    expect(url.searchParams.has('code_challenge')).toBe(false);
  });
});

describe('redirect answer', () => {
  it('reads a code from the query and a token from the fragment', () => {
    expect(readRedirect(new URL('https://app.example.test/?code=c1&state=s1'))).toMatchObject({ code: 'c1', state: 's1' });
    expect(readRedirect(new URL('https://app.example.test/#access_token=t1&expires_in=3599&state=s2'))).toMatchObject({
      accessToken: 't1',
      expiresIn: 3599,
      state: 's2',
    });
    expect(readRedirect(new URL('https://app.example.test/#/settings'))).toBeUndefined();
  });

  it('refuses a state this tab did not start, and answers the genuine one only once', async () => {
    const s = store();
    const state = new URL(await begin(s)).searchParams.get('state')!;
    expect(() => takePending({ state: 'forged', code: 'c' }, s)).toThrow(StorageError);
    // A forged answer leaves the request in flight; the genuine one spends it.
    expect(takePending({ state, code: 'c' }, s).provider).toBe('dropbox');
    expect(() => takePending({ state, code: 'c' }, s)).toThrow('state mismatch');
  });

  it('turns a refused consent into an auth error', async () => {
    const s = store();
    const state = new URL(await begin(s)).searchParams.get('state')!;
    expect(() => takePending({ state, error: 'access_denied' }, s)).toThrow(expect.objectContaining({ kind: 'auth' }));
  });
});
