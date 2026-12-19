/** One plan the relay offers (`GET /v1/plans`, `docs/server-api.md`). */
export interface Plan {
  code: string;
  months: number;
  priceCents: number;
  currency: string;
}

/** What an account costs when the relay does not say (owner, 2026-12-19): monthly only; the yearly 12 EUR is not offered yet. */
export const FALLBACK_PLANS: readonly Plan[] = [{ code: 'monthly', months: 1, priceCents: 150, currency: 'EUR' }];

/** The valid plans of the relay's answer; an answer without one counts as no answer. */
export function readPlans(answer: unknown): Plan[] {
  const list = (answer as { plans?: unknown } | null)?.plans;
  if (!Array.isArray(list)) return [...FALLBACK_PLANS];
  const plans = list.filter(
    (p): p is Plan =>
      typeof p?.code === 'string' &&
      Number.isInteger(p.months) &&
      p.months > 0 &&
      Number.isInteger(p.priceCents) &&
      p.priceCents >= 0 &&
      typeof p.currency === 'string' &&
      /^[A-Z]{3}$/.test(p.currency),
  );
  return plans.length ? plans.map(({ code, months, priceCents, currency }) => ({ code, months, priceCents, currency })) : [...FALLBACK_PLANS];
}

/** The plans the relay offers now; the fallback when it cannot be reached. */
export async function fetchPlans(url: string): Promise<Plan[]> {
  try {
    const res = await fetch(`${url}/v1/plans`);
    return readPlans(res.ok ? await res.json() : null);
  } catch {
    return [...FALLBACK_PLANS];
  }
}
