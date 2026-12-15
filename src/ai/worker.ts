/// <reference lib="webworker" />
import { env, pipeline, type TextGenerationPipeline } from '@huggingface/transformers';
import ortMjs from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.mjs?url';
import ortWasm from 'onnxruntime-web/ort-wasm-simd-threaded.asyncify.wasm?url';
import { MODEL_DTYPE, MODEL_ID, MODEL_REVISION, type WorkerReply, type WorkerRequest } from './local-model';

// The runtime ships with the app; only the model files come from the model host, on opt-in.
env.allowLocalModels = false;
const onnx = env.backends.onnx as { wasm?: { wasmPaths?: unknown } };
if (onnx.wasm) onnx.wasm.wasmPaths = { mjs: new URL(ortMjs, self.location.href).href, wasm: new URL(ortWasm, self.location.href).href };

/** Qwen3 opens its answer with a thinking block even when told not to think; it is never shown or parsed. */
const THINK = /^\s*<think>[\s\S]*?<\/think>\s*/;

let generator: Promise<TextGenerationPipeline> | null = null;
const post = (reply: WorkerReply): void => self.postMessage(reply);

function load(): Promise<TextGenerationPipeline> {
  generator ??= pipeline('text-generation', MODEL_ID, {
    device: 'webgpu',
    dtype: MODEL_DTYPE,
    revision: MODEL_REVISION,
    progress_callback: (p) => {
      if (p.status === 'progress_total') post({ type: 'progress', loaded: p.loaded, total: p.total });
    },
  }) as Promise<TextGenerationPipeline>;
  generator.catch(() => (generator = null));
  return generator;
}

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const req = event.data;
  try {
    const gen = await load();
    if (req.type === 'load') return post({ type: 'ready' });
    const out = await gen(
      [
        { role: 'system', content: req.prompt.system },
        { role: 'user', content: req.prompt.user },
      ],
      { max_new_tokens: 160, do_sample: false, tokenizer_encode_kwargs: { enable_thinking: false } },
    );
    const message = (out as { generated_text: { content: string }[] }[])[0]?.generated_text.at(-1)?.content ?? '';
    post({ type: 'answer', id: req.id, text: message.replace(THINK, '') });
  } catch (e) {
    post({ type: 'error', id: req.type === 'ask' ? req.id : undefined, message: e instanceof Error ? e.message : String(e) });
  }
};
