import { model as defaultModel, type Model } from '../domain/model';
import { eligibleScenarios, reasonHits, suggestScenarios, urgencyOf, type SupportInput, type SupportResult } from '../domain/support';
import { parseModelResult } from './parse';
import { buildPrompt, type ModelPrompt } from './prompt';

/** Asks the on-device model; resolves with its raw text answer. */
export type Ask = (prompt: ModelPrompt, signal: AbortSignal) => Promise<string>;

export interface Suggestion extends SupportResult {
  engine: 'rules' | 'model';
}

export const MODEL_TIMEOUT_MS = 8000;

/**
 * Both engines, one output. The rule engine always answers; the model is asked only
 * when there is one, outside a safety state, and its answer is used only when it is
 * valid and arrives in time. Urgency always comes from the rules.
 */
export async function suggestSupport(
  input: SupportInput,
  ask: Ask | null,
  now: number = Date.now(),
  timeoutMs: number = MODEL_TIMEOUT_MS,
  m: Model = defaultModel,
  cancel?: AbortSignal,
): Promise<Suggestion> {
  const rules: Suggestion = { ...suggestScenarios(input, m), engine: 'rules' };
  const eligible = eligibleScenarios(input, m);
  if (!ask || rules.urgency === 'safety' || !eligible.length) return rules;

  const allowed = new Map(eligible.map((s) => [s.id, reasonHits(s, input, m).map(([, code]) => code)]));
  const abort = new AbortController();
  cancel?.addEventListener('abort', () => abort.abort(), { once: true });
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      abort.abort();
      reject(new Error('timeout'));
    }, timeoutMs);
  });
  try {
    const raw = await Promise.race([ask(buildPrompt(input, eligible, now, m), abort.signal), timeout]);
    const parsed = parseModelResult(raw, allowed);
    return parsed ? { ...parsed, urgency: urgencyOf(input), engine: 'model' } : rules;
  } catch {
    return rules;
  } finally {
    clearTimeout(timer);
  }
}
