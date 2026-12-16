import { StorageError, type ProviderId, type RestoreState, type StorageProvider } from './provider';

/** Where the fake keeps its state: memory in unit tests, localStorage in an e2e build so a reload keeps it. */
export type FakeBacking = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;

export function memoryBacking(): FakeBacking {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

interface FakeState {
  connected: boolean;
  /** Set by a test to make `restore` answer `needs-tap`. */
  expired?: boolean;
  files: Record<string, string>;
}

/** A fictional account for unit and e2e tests; it never leaves the device. */
export const FAKE_ACCOUNT = 'misty@example.test';

const toB64 = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes));
const fromB64 = (text: string): Uint8Array => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** An in-memory provider: connects without leaving the page and keeps files in its backing. */
export class FakeProvider implements StorageProvider {
  private readonly key: string;

  constructor(
    readonly id: ProviderId,
    private readonly backing: FakeBacking = memoryBacking(),
  ) {
    this.key = `feeltuner.fakeStorage.${id}`;
  }

  private load(): FakeState {
    const raw = this.backing.getItem(this.key);
    return raw ? (JSON.parse(raw) as FakeState) : { connected: false, files: {} };
  }

  private save(state: FakeState): void {
    this.backing.setItem(this.key, JSON.stringify(state));
  }

  /** The connected state, or `auth` as a real provider answers without a live connection. */
  private live(): FakeState {
    const state = this.load();
    if (!state.connected || state.expired) throw new StorageError('auth');
    return state;
  }

  async connect(_returnTo: string): Promise<void> {
    this.save({ ...this.load(), connected: true, expired: false });
  }

  async restore(): Promise<RestoreState> {
    const state = this.load();
    if (!state.connected) return 'none';
    return state.expired ? 'needs-tap' : 'ready';
  }

  /** Disconnecting keeps the files, as a real account does. */
  async disconnect(): Promise<void> {
    this.save({ ...this.load(), connected: false, expired: false });
  }

  async account(): Promise<string | undefined> {
    return this.load().connected ? FAKE_ACCOUNT : undefined;
  }

  async read(name: string): Promise<Uint8Array> {
    const text = this.live().files[name];
    if (text === undefined) throw new StorageError('missing', name);
    return fromB64(text);
  }

  async write(name: string, bytes: Uint8Array): Promise<void> {
    const state = this.live();
    this.save({ ...state, files: { ...state.files, [name]: toB64(bytes) } });
  }

  async remove(name: string): Promise<void> {
    const state = this.live();
    const { [name]: _gone, ...files } = state.files;
    this.save({ ...state, files });
  }

  /** Test hook: the stored connection expires, as Google's does after about an hour. */
  expire(): void {
    this.save({ ...this.load(), expired: true });
  }
}
