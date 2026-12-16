import { MAX_SCENARIOS, type ReasonCode, type SupportResult } from '../domain/support';
import { REASON_CODES } from './prompt';

const URGENCIES: readonly string[] = ['none', 'gentle', 'safety'];
const KEYS = ['reasonCodes', 'scenarioIds', 'urgency'];
/** A model may wrap its JSON in one markdown fence; nothing else around it is accepted. */
const FENCE = /^```(?:json)?\s*([\s\S]*?)\s*```$/;

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

/** The answer's one JSON object when it has exactly the given keys (sorted); null otherwise. */
function parseObject(raw: string, keys: readonly string[]): Record<string, unknown> | null {
  const text = raw.trim();
  let data: unknown;
  try {
    data = JSON.parse(FENCE.exec(text)?.[1] ?? text);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;
  return Object.keys(data).sort().join() === keys.join() ? (data as Record<string, unknown>) : null;
}

/**
 * Strict parse and schema check of a model answer. `allowed` maps each eligible
 * scenario id to the reason codes that are true for it, so a model can neither
 * invent an id nor claim a reason the person's data does not back. Null when invalid.
 */
export function parseModelResult(raw: string, allowed: ReadonlyMap<string, readonly ReasonCode[]>): SupportResult | null {
  const data = parseObject(raw, KEYS);
  if (!data) return null;
  const { scenarioIds: ids, reasonCodes: codes, urgency } = data;
  if (!isStrings(ids) || !isStrings(codes) || typeof urgency !== 'string' || !URGENCIES.includes(urgency)) return null;
  if (!ids.length || ids.length > MAX_SCENARIOS || codes.length !== ids.length || new Set(ids).size !== ids.length) return null;
  const valid = ids.every((id, i) => {
    const code = codes[i] as ReasonCode;
    return REASON_CODES.includes(code) && (allowed.get(id)?.includes(code) ?? false);
  });
  return valid ? { scenarioIds: ids, reasonCodes: codes as ReasonCode[], urgency: urgency as SupportResult['urgency'] } : null;
}

/** The most ids a phrase answer may name. */
export const MAX_PHRASE_IDS = 3;

/** Strict parse of a phrase answer `{ "ids": [...] }`: 1-3 distinct ids, each from the list shown. Null when invalid. */
export function parsePhraseResult(raw: string, allowed: ReadonlySet<string>): string[] | null {
  const ids = parseObject(raw, ['ids'])?.ids;
  if (!isStrings(ids) || !ids.length || ids.length > MAX_PHRASE_IDS || new Set(ids).size !== ids.length) return null;
  return ids.every((id) => allowed.has(id)) ? ids : null;
}
