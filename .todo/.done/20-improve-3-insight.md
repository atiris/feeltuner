# 20 Review and improve 3/5 - Insight and support

Depends on: 19-improve-2-partner.md
Read: `.specify/index.md` and every spec it lists that covers the focus,
`.specify/competitors.md`; the owner's private brief in `../brief/` (read only,
never quote it into git).

## Goal
Check that the owner's requirements in the focus are met as well as they can be,
learn what users of similar apps want, miss and complain about, then make the app
better in that direction while every requirement still holds.
Focus: my city, stats and patterns, life areas (frequent `other` texts -> new areas?), body heat figure, what-now advice, support scenarios, on-device AI suggestions.
Rules for this plan: nothing goes to `BACKLOG.md`; everything found in the focus is
fixed here. Before step 2, take every `BACKLOG.md` entry that touches the focus,
fix it in step 2 and delete its line. Earlier rounds' `.research/improve-*.md` are
read first so no improvement is repeated or undone.

### Step 1 - Audit and research [opus]
Done 2026-12-16: `.research/improve-3.md` has 7 decisions; Step 2 also takes backlog
"City light not drawn" (decision 5) and "City stats desktop layout" (decision 6).
User voices came from review aggregators (justuseapp, dated) and two primary pages;
Reddit threads were not found, so none are cited.
- [x] Requirement audit: for each requirement in the focus (brief + specs) drive the
      app with the Playwright MCP at 390x844 (then 1440x900) as a real user and rate
      it: met / met poorly / missing, with the concrete reason (taps, time, clarity,
      liquid feel, SK wording, privacy).
- [x] User voices: WebSearch (several queries in one turn) and read reviews, Reddit
      and forum threads, app store review summaries and articles about journaling and insight apps (Reflectly, Daylio stats, Bearable correlations, Stoic, Rosebud, Wysa and similar);
      collect at least 15 distinct wishes / complaints with dated source links.
      New competitor facts go to `.specify/competitors.md` with dated sources.
- [x] Write `.research/improve-3.md` (create `.research/index.md` if missing,
      structured like `.specify/`): audit table, user voices grouped by theme, and
      a ranked decision list of 4-8 improvements, each with WHAT, WHY (requirement or
      user voice), how it keeps every requirement, the files it touches and its
      check. Reject ideas that break a principle (local first, no guilt mechanics,
      no therapy claims, liquid is the interface) and say why in one line.
- [x] Update `.specify/` with the accepted WHAT/WHY so later rounds build on it.

### Step 2 - Implement the decided improvements
- [x] Implement the decision list top-down, plus the focus backlog entries; tick each
      item in `.research/improve-3.md`. EN and SK texts written natively.
- [x] One e2e for the most important new path (city spec: lights, time here, noticing); unit tests for the new pure logic.
- [x] Done 2026-12-16: re-run the audit rows rated poorly or missing with the Playwright MCP; each
      must now be met, or the reason it is not goes into the research file.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green, the live site opens at 390x844.

## Done - 2026-12-16

Shipped: the seven decisions of `.research/improve-3.md` (city lights, time-here sheet, noticing sentences, readable body figure, area steps, own areas, desktop patterns, honest AI wording); both focus backlog entries removed. Re-audit passed. Nothing added to BACKLOG.md. Not run: AI model download (no WebGPU headless).
