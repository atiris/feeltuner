import type { Variant } from '../domain/model';
import { MAX_SCENARIOS, type ReasonCode, type SupportResult } from '../domain/support';

const URGENCIES: readonly string[] = ['none', 'gentle', 'safety'];
const KEYS = ['reasonCodes', 'scenarioIds', 'urgency', 'variants'];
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

/** What a model may name for one eligible scenario: the reasons true for it and its listed variants. */
export interface Allowed {
  reasons: readonly ReasonCode[];
  variants: readonly Variant[];
}

/**
 * Strict parse and schema check of a model answer. `allowed` maps each eligible
 * scenario id to the reason codes that are true for it and to its variants, so a model
 * can neither invent an id or a shade nor claim a reason the person's data does not
 * back. Null when invalid.
 */
export function parseModelResult(raw: string, allowed: ReadonlyMap<string, Allowed>): SupportResult | null {
  const data = parseObject(raw, KEYS);
  if (!data) return null;
  const { scenarioIds: ids, reasonCodes: codes, variants, urgency } = data;
  if (!isStrings(ids) || !isStrings(codes) || !isStrings(variants) || typeof urgency !== 'string' || !URGENCIES.includes(urgency)) return null;
  if (!ids.length || ids.length > MAX_SCENARIOS || new Set(ids).size !== ids.length) return null;
  if (codes.length !== ids.length || variants.length !== ids.length) return null;
  const valid = ids.every((id, i) => {
    const ok = allowed.get(id);
    return !!ok && ok.reasons.includes(codes[i] as ReasonCode) && ok.variants.includes(variants[i] as Variant);
  });
  return valid
    ? { scenarioIds: ids, reasonCodes: codes as ReasonCode[], variants: variants as Variant[], urgency: urgency as SupportResult['urgency'] }
    : null;
}

/** The most ids a phrase answer may name. */
export const MAX_PHRASE_IDS = 3;

/** Strict parse of a phrase answer `{ "ids": [...] }`: 1-3 distinct ids, each from the list shown. Null when invalid. */
export function parsePhraseResult(raw: string, allowed: ReadonlySet<string>): string[] | null {
  const ids = parseObject(raw, ['ids'])?.ids;
  if (!isStrings(ids) || !ids.length || ids.length > MAX_PHRASE_IDS || new Set(ids).size !== ids.length) return null;
  return ids.every((id) => allowed.has(id)) ? ids : null;
}
