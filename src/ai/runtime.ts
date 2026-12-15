import { MODEL_BYTES, MODEL_CACHE, MODEL_FILE_URL, RUNTIME_CACHE, type WorkerReply, type WorkerRequest } from './local-model';
import { RESULT_SCHEMA, type ModelPrompt } from './prompt';
import type { Ask } from './suggest';

/** `browser`: the browser's built-in model (Prompt API); `local`: our own small model on WebGPU. */
export type RuntimeKind = 'browser' | 'local';

export interface Runtime {
  kind: RuntimeKind;
  /** Download size in bytes; null when the browser manages its own model. */
  size: number | null;
  installed(): Promise<boolean>;
  /** Downloads (on first use) and loads the model; only ever called after the person opted in. */
  prepare(onProgress: (fraction: number) => void): Promise<void>;
  ask: Ask;
  /** Deletes the downloaded model; the browser's own model cannot be removed from a page. */
  remove(): Promise<void>;
}

// --- Browser built-in model (Prompt API); typed here because the DOM library does not know it yet.

type Availability = 'unavailable' | 'downloadable' | 'downloading' | 'available';
interface LanguageModelSession {
  prompt(input: string, options: { responseConstraint: unknown; signal: AbortSignal }): Promise<string>;
  destroy(): void;
}
interface LanguageModelApi {
  availability(options: object): Promise<Availability>;
  create(options: object): Promise<LanguageModelSession>;
}

const LANGUAGES = {
  expectedInputs: [{ type: 'text', languages: ['en'] }],
  expectedOutputs: [{ type: 'text', languages: ['en'] }],
};

function browserRuntime(api: LanguageModelApi): Runtime {
  return {
    kind: 'browser',
    size: null,
    installed: async () => (await api.availability(LANGUAGES)) === 'available',
    async prepare(onProgress) {
      const session = await api.create({
        ...LANGUAGES,
        monitor: (m: EventTarget) => m.addEventListener('downloadprogress', (e) => onProgress((e as ProgressEvent).loaded)),
      });
      session.destroy();
    },
    async ask(prompt: ModelPrompt, signal: AbortSignal) {
      const session = await api.create({ ...LANGUAGES, initialPrompts: [{ role: 'system', content: prompt.system }], signal });
      try {
        return await session.prompt(prompt.user, { responseConstraint: RESULT_SCHEMA, signal });
      } finally {
        session.destroy();
      }
    },
    remove: async () => {},
  };
}

// --- Local model in a Web Worker.

function localRuntime(): Runtime {
  let worker: Worker | null = null;
  let nextId = 1;
  const asks = new Map<number, { resolve: (text: string) => void; reject: (e: Error) => void }>();
  let loading: { resolve: () => void; reject: (e: Error) => void; progress: (f: number) => void } | null = null;

  function get(): Worker {
    if (worker) return worker;
    worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module', name: 'feeltuner-ai' });
    worker.onmessage = (event: MessageEvent<WorkerReply>) => {
      const r = event.data;
      if (r.type === 'progress') return loading?.progress(r.total ? r.loaded / r.total : 0);
      const id = r.type === 'answer' || r.type === 'error' ? r.id : undefined;
      if (id !== undefined) {
        const pending = asks.get(id);
        asks.delete(id);
        return r.type === 'answer' ? pending?.resolve(r.text) : pending?.reject(new Error(r.type === 'error' ? r.message : ''));
      }
      if (r.type === 'ready') loading?.resolve();
      else if (r.type === 'error') loading?.reject(new Error(r.message));
      loading = null;
    };
    return worker;
  }
  const send = (req: WorkerRequest): void => get().postMessage(req);

  return {
    kind: 'local',
    size: MODEL_BYTES,
    async installed() {
      if (!('caches' in globalThis) || !(await caches.has(MODEL_CACHE))) return false;
      return (await (await caches.open(MODEL_CACHE)).match(MODEL_FILE_URL)) !== undefined;
    },
    prepare: (progress) =>
      new Promise<void>((resolve, reject) => {
        loading = { resolve, reject, progress };
        send({ type: 'load' });
      }),
    ask: (prompt, signal) =>
      new Promise<string>((resolve, reject) => {
        const id = nextId++;
        asks.set(id, { resolve, reject });
        signal.addEventListener('abort', () => {
          asks.delete(id);
          reject(new Error('aborted'));
        });
        send({ type: 'ask', id, prompt });
      }),
    async remove() {
      worker?.terminate();
      worker = null;
      for (const a of asks.values()) a.reject(new Error('removed'));
      asks.clear();
      loading?.reject(new Error('removed'));
      loading = null;
      if ('caches' in globalThis) await Promise.all([caches.delete(MODEL_CACHE), caches.delete(RUNTIME_CACHE)]);
    },
  };
}

interface GpuAdapter {
  features: { has(name: string): boolean };
}

/** The best runtime this device offers, chosen once at start; null means rules only. */
export async function detectRuntime(): Promise<Runtime | null> {
  const api = (globalThis as { LanguageModel?: LanguageModelApi }).LanguageModel;
  try {
    if (api && (await api.availability(LANGUAGES)) !== 'unavailable') return browserRuntime(api);
  } catch {
    // An unusable built-in model: try the local one.
  }
  const gpu = (navigator as { gpu?: { requestAdapter(): Promise<GpuAdapter | null> } }).gpu;
  try {
    // The 4-bit model computes in fp16, which needs the shader-f16 feature.
    const adapter = await gpu?.requestAdapter();
    return adapter?.features.has('shader-f16') ? localRuntime() : null;
  } catch {
    return null;
  }
}
