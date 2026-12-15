import { detectRuntime, type Runtime, type RuntimeKind } from '../ai/runtime';
import type { Ask } from '../ai/suggest';
import { getDb, getSetting, setSetting } from '../data/db';

/** "Smart suggestions on this device": off until the person opts in and the model is on the device. */
export const ai = $state<{
  ready: boolean;
  enabled: boolean;
  runtime: RuntimeKind | null;
  size: number | null;
  installed: boolean;
  status: 'idle' | 'downloading' | 'error';
  progress: number;
}>({ ready: false, enabled: false, runtime: null, size: null, installed: false, status: 'idle', progress: 0 });

const SETTING = 'smartSuggestions';
let runtime: Runtime | null = null;
let started: Promise<void> | null = null;

/** Detects the runtime once; nothing is downloaded here. */
export function initAi(): Promise<void> {
  started ??= (async () => {
    try {
      runtime = await detectRuntime();
      ai.runtime = runtime?.kind ?? null;
      ai.size = runtime?.size ?? null;
      ai.installed = (await runtime?.installed()) ?? false;
      ai.enabled = ai.installed && ((await getSetting<boolean>(await getDb(), SETTING)) ?? false);
    } catch {
      runtime = null;
      ai.runtime = null;
    }
    ai.ready = true;
  })();
  return started;
}

async function store(enabled: boolean): Promise<void> {
  ai.enabled = enabled;
  await setSetting(await getDb(), SETTING, enabled);
}

/** The opt-in: downloads the model on first use, with progress, then turns suggestions on. */
export async function enableAi(): Promise<void> {
  if (!runtime || ai.status === 'downloading') return;
  ai.status = 'downloading';
  ai.progress = 0;
  try {
    await runtime.prepare((f) => (ai.progress = Math.min(1, Math.max(0, f))));
    ai.installed = true;
    ai.status = 'idle';
    await store(true);
  } catch {
    ai.status = 'error';
  }
}

export const disableAi = (): Promise<void> => store(false);

export async function deleteModel(): Promise<void> {
  await runtime?.remove();
  ai.installed = false;
  ai.status = 'idle';
  await store(false);
}

/** The model's ask when suggestions are on; null keeps the rule engine alone. */
export const modelAsk = (): Ask | null => (ai.enabled && runtime ? runtime.ask : null);
