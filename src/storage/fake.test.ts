import { describe, expect, it } from 'vitest';
import { FAKE_ACCOUNT, FakeProvider, memoryBacking } from './fake';

const bytes = (...n: number[]): Uint8Array => new Uint8Array(n);

describe('fake provider', () => {
  it('connects, writes, overwrites, reads and removes', async () => {
    const p = new FakeProvider('dropbox');
    expect(await p.restore()).toBe('none');
    await expect(p.write('backup', bytes(1))).rejects.toMatchObject({ kind: 'auth' });
    await p.connect('#/settings');
    expect(await p.restore()).toBe('ready');
    expect(await p.account()).toBe(FAKE_ACCOUNT);
    await expect(p.read('backup')).rejects.toMatchObject({ kind: 'missing' });
    await p.write('backup', bytes(1, 2, 3));
    await p.write('backup', bytes(0, 255));
    expect(await p.read('backup')).toEqual(bytes(0, 255));
    await p.remove('backup');
    await p.remove('backup');
    await expect(p.read('backup')).rejects.toMatchObject({ kind: 'missing' });
  });

  it('keeps its files across instances on one backing, and asks for a tap once expired', async () => {
    const backing = memoryBacking();
    const a = new FakeProvider('google', backing);
    await a.connect('#/');
    await a.write('backup', bytes(7));
    const b = new FakeProvider('google', backing);
    expect(await b.read('backup')).toEqual(bytes(7));
    b.expire();
    expect(await a.restore()).toBe('needs-tap');
    await expect(a.read('backup')).rejects.toMatchObject({ kind: 'auth' });
    await a.disconnect();
    expect(await a.restore()).toBe('none');
    expect(await a.account()).toBeUndefined();
  });
});
