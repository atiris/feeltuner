Depends on: drops-4-study.md

# Cycle 1 - simple cycle and fertile-day log in the intimate records

WHAT: a `cycle` record kind: period days with flow, optional symptoms, a predicted
next period and fertile window shown as an estimate, a month view, feelings of family
planning as normal feelings; a card recommends specialised apps for detail. WHY: owner
2026-12-19; research `.research/cycle-tracking.md` (read it first, it has the open
questions). Affected: `.specify/` (`home-and-records.md`, `privacy-sharing.md`,
`product.md`, `competitors.md`), `src/domain/` (a pure cycle engine), the record kinds
and composer, the sealed storage of intimate rows, locales en/sk, `#/design` only if a
new component appears. DB: alpha, bump the version and recreate stores (AGENTS.md).

## Decisions

- Sealed like `intimate` (profile PIN), same opt-in, never in kid or guest profiles,
  never in shared views unless one record is shared on purpose.
- Pure engine first: average length of the last 3-6 cycles, predicted start, a
  fertile window of 6 days ending on the estimated ovulation day (cycle length - 14),
  widened when cycles vary; always "estimate" in the text, never contraception.
- Wording is neutral and inclusive ("period", "fertile days"); Slovak native.
- Planning a child is not a mode: its feelings use the normal feelings; add a short
  what-now set for hope, waiting, disappointment, pressure.
- Second review subagent on a different model (intimate privacy), per AGENTS.md.

### Step 1 - Sources and spec
- [x] Dated primary sources for expectations and medical limits into `.specify/competitors.md`; fold the research into the specs; settle the open questions (decided: owner profile only; neutral wording; contraception and pregnancy out of scope; toggle in Fine-tuning next to "record sex", no own Me header; sources NHS and ACOG in competitors round 6, no competitor brand named)
### Step 2 - Engine and record kind
- [x] `src/domain/cycle.ts` with tests; private kind `cycle` and `src/data/cycle.ts` (one sealed record per date). No DB version bump: `private` store holds kinds as data, no schema change. The composer kind comes with step 3
### Step 3 - Screens
- [x] Page `#/cycle` (Misty menu bead "Cycle", feature "Cycle log" opt-in, adult, owner only): month view, day form, estimate, doctor line, "more detail" card; locales en/sk; `e2e/cycle.spec.ts` (mobile and desktop projects). Decision: a page like `#/body`, not a composer kind, and cycle days stay out of the journal timeline
- [x] `npm run check`, `npm test`, related e2e (cycle, menu, dock, private-records, profiles) green
- [x] Playwright MCP look at `#/cycle` 390x844 then 1440x900: fixed oval day cells on desktop (fixed 44px circles), title-cased headings (first letter only), awkward Slovak doctor line. Full `npm run e2e` run after this (result in the commit)
- [x] Second-model (Opus) review: no sealing or isolation leak. Fixed: the sealed text now says a backup carries the records, a past predicted start is hidden, spec 2-6 cycles. Left (low) in the backlog: read-error overwrite, future days, midnight rollover

## Finish

Move to `.done/`, commit.

## Done - 2026-12-19

Shipped: pure cycle engine, sealed `cycle` days, `#/cycle` page (month view, day form, estimate, doctor line, "more detail" card), Fine-tuning opt-in, en/sk, e2e. Checks: npm run check, npm test, full npm run e2e (186 passed). Left out (BACKLOG): low-severity robustness items from the review.
