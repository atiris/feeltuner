import { model as defaultModel, type Model } from '../domain/model';
import {
  MAX_HITS,
  matchPhrase,
  phraseCandidates,
  phraseKey,
  rankPhrase,
  type PhraseOptions,
  type PhraseRef,
  type TextOf,
} from '../domain/phrase-match';
import { eligibleScenarios, reasonHits, suggestScenarios, urgencyOf, type SupportInput, type SupportResult } from '../domain/support';
import { parseModelResult, parsePhraseResult } from './parse';
import { buildPhrasePrompt, buildPrompt, type ModelPrompt } from './prompt';

/** Asks the on-device model; resolves with its raw text answer. */
export type Ask = (prompt: ModelPrompt, signal: AbortSignal) => Promise<string>;

export interface Suggestion extends SupportResult {
  engine: 'rules' | 'model';
}

export const MODEL_TIMEOUT_MS = 8000;

/** The model's raw answer, or a rejection on an error, a timeout or a cancel. */
async function askWithin(ask: Ask, prompt: ModelPrompt, timeoutMs: number, cancel?: AbortSignal): Promise<string> {
  if (cancel?.aborted) throw new Error('cancelled');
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
    return await Promise.race([ask(prompt, abort.signal), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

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
  if (!ask || rules.urgency === 'safety') return rules;
  // Only scenarios with a reason the person's data backs: any other pick would be rejected.
  const options = eligibleScenarios(input, m)
    .map((scenario) => ({ scenario, reasons: reasonHits(scenario, input, m).map(([, code]) => code) }))
    .filter((o) => o.reasons.length);
  if (!options.length) return rules;

  const allowed = new Map(options.map((o) => [o.scenario.id, { reasons: o.reasons, variants: o.scenario.variants }]));
  try {
    const parsed = parseModelResult(await askWithin(ask, buildPrompt(input, options, now, m), timeoutMs, cancel), allowed);
    return parsed ? { ...parsed, urgency: urgencyOf(input), engine: 'model' } : rules;
  } catch {
    return rules;
  }
}

export interface PhraseFound {
  refs: PhraseRef[];
  engine: 'words' | 'model';
}

/**
 * Phrase search with both engines. Word matching always answers; the model, when on,
 * picks up to three ids from a short candidate list, and its valid picks lead, topped
 * up with the word matches. The phrase only travels in memory to the on-device model.
 */
export async function findByPhrase(
  phrase: string,
  text: TextOf,
  opts: PhraseOptions,
  ask: Ask | null,
  timeoutMs: number = MODEL_TIMEOUT_MS,
  m: Model = defaultModel,
  cancel?: AbortSignal,
): Promise<PhraseFound> {
  const words: PhraseFound = { refs: matchPhrase(phrase, text, opts, m).map(({ kind, id }) => ({ kind, id })), engine: 'words' };
  if (!ask || !phrase.trim()) return words;

  const candidates = new Map(phraseCandidates(rankPhrase(phrase, text, opts, m), opts, m).map((r) => [phraseKey(r), r]));
  try {
    const ids = parsePhraseResult(await askWithin(ask, buildPhrasePrompt(phrase, [...candidates.values()]), timeoutMs, cancel), new Set(candidates.keys()));
    if (!ids) return words;
    const picked = ids.map((id) => candidates.get(id)!);
    const rest = words.refs.filter((r) => !ids.includes(phraseKey(r)));
    return { refs: [...picked, ...rest].slice(0, MAX_HITS), engine: 'model' };
  } catch {
    return words;
  }
}
