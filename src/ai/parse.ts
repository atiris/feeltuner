import { MAX_SCENARIOS, type ReasonCode, type SupportResult } from '../domain/support';
import { REASON_CODES } from './prompt';

const URGENCIES: readonly string[] = ['none', 'gentle', 'safety'];
const KEYS = ['reasonCodes', 'scenarioIds', 'urgency'];
/** A model may wrap its JSON in one markdown fence; nothing else around it is accepted. */
const FENCE = /^```(?:json)?\s*([\s\S]*?)\s*```$/;

const isStrings = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

/**
 * Strict parse and schema check of a model answer. `allowed` maps each eligible
 * scenario id to the reason codes that are true for it, so a model can neither
 * invent an id nor claim a reason the person's data does not back. Null when invalid.
 */
export function parseModelResult(raw: string, allowed: ReadonlyMap<string, readonly ReasonCode[]>): SupportResult | null {
  const text = raw.trim();
  let data: unknown;
  try {
    data = JSON.parse(FENCE.exec(text)?.[1] ?? text);
  } catch {
    return null;
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) return null;
  if (Object.keys(data).sort().join() !== KEYS.join()) return null;
  const { scenarioIds: ids, reasonCodes: codes, urgency } = data as Record<string, unknown>;
  if (!isStrings(ids) || !isStrings(codes) || typeof urgency !== 'string' || !URGENCIES.includes(urgency)) return null;
  if (!ids.length || ids.length > MAX_SCENARIOS || codes.length !== ids.length || new Set(ids).size !== ids.length) return null;
  const valid = ids.every((id, i) => {
    const code = codes[i] as ReasonCode;
    return REASON_CODES.includes(code) && (allowed.get(id)?.includes(code) ?? false);
  });
  return valid ? { scenarioIds: ids, reasonCodes: codes as ReasonCode[], urgency: urgency as SupportResult['urgency'] } : null;
}
