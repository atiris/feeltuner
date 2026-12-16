import type { ModelPrompt } from './prompt';

/** Qwen3 0.6B (Apache-2.0), 4-bit weights with fp16 activations, pinned so the download never changes under us. */
export const MODEL_NAME = 'Qwen3 0.6B';
export const MODEL_ID ='onnx-community/Qwen3-0.6B-ONNX';
export const MODEL_REVISION = '79346d370dfae34801d26993fda9ae2372900fd0';
export const MODEL_DTYPE = 'q4f16';
/** Model weights and tokenizer from the model host plus the runtime from this app, in bytes. */
export const MODEL_BYTES = 606_000_000;
/** Where transformers.js keeps downloaded files (its default Cache Storage name). */
export const MODEL_CACHE = 'transformers-cache';
/** Where the service worker keeps the AI worker and runtime after the opt-in (see vite.config.ts). */
export const RUNTIME_CACHE = 'feeltuner-ai';
export const MODEL_FILE_URL = `https://huggingface.co/${MODEL_ID}/resolve/${MODEL_REVISION}/onnx/model_${MODEL_DTYPE}.onnx`;

export type WorkerRequest = { type: 'load' } | { type: 'ask'; id: number; prompt: ModelPrompt };

export type WorkerReply =
  | { type: 'progress'; loaded: number; total: number }
  | { type: 'ready' }
  | { type: 'answer'; id: number; text: string }
  | { type: 'error'; id?: number; message: string };
