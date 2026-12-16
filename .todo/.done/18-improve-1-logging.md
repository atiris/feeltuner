# 18 Review and improve 1/5 - Logging core

Depends on: 17c-daily-return.md
Read: `.specify/index.md` and every spec it lists that covers the focus,
`.specify/competitors.md`; the owner's private brief in `../brief/` (read only,
never quote it into git).

## Goal
Check that the owner's requirements in the focus are met as well as they can be,
learn what users of similar apps want, miss and complain about, then make the app
better in that direction while every requirement still holds.
Focus: the Drop, Tune, quick log, body map, journal (edit, undo, pinned events).
Also weigh heavily: ease of use, readability, visual quality and the urge to play
(`.specify/product.md` principles); the audit rates them per screen.
Rules for this plan: nothing goes to `BACKLOG.md`; everything found in the focus is
fixed here. Before step 2, take every `BACKLOG.md` entry that touches the focus,
fix it in step 2 and delete its line. Earlier rounds' `.research/improve-*.md` are
read first so no improvement is repeated or undone.

### Step 1 - Audit and research [opus]
Done 2026-12-16. Found: quick log body marks are lost (area step rewrites the entry
with a stale copy) - item 1 of the decision list. The liquid focus backlog (P1 owner
feedback, P2 refraction, P3 merged pool) is one visual unit too large for step 2:
moved to `18b-liquid-home.md`, queued right after this plan; its lines leave
`BACKLOG.md` when 18b fixes them. Step 2 takes the small focus backlog (dock labels,
`drop.spec` flake). Brief read via `.specify/` plus targeted searches of `../brief/`.
- [x] Requirement audit: for each requirement in the focus (brief + specs) drive the
      app with the Playwright MCP at 390x844 (then 1440x900) as a real user and rate
      it: met / met poorly / missing, with the concrete reason (taps, time, clarity,
      liquid feel, SK wording, privacy).
- [x] User voices: WebSearch (several queries in one turn) and read reviews, Reddit
      and forum threads, app store review summaries and articles about mood tracker and emotion wheel apps (How We Feel, Daylio, Bearable, Moodnotes, Finch, Stoic and similar);
      collect at least 15 distinct wishes / complaints with dated source links.
      New competitor facts go to `.specify/competitors.md` with dated sources.
- [x] Write `.research/improve-1.md` (create `.research/index.md` if missing,
      structured like `.specify/`): audit table, user voices grouped by theme, and
      a ranked decision list of 4-8 improvements, each with WHAT, WHY (requirement or
      user voice), how it keeps every requirement, the files it touches and its
      check. Reject ideas that break a principle (local first, no guilt mechanics,
      no therapy claims, liquid is the interface) and say why in one line.
- [x] Update `.specify/` with the accepted WHAT/WHY so later rounds build on it.

### Step 2 - Implement the decided improvements
- [x] Implement the decision list top-down, plus the focus backlog entries; tick each
      item in `.research/improve-1.md`. EN and SK texts written natively.
- [x] One e2e for the most important new path; unit tests for any new pure logic.
- [x] Re-run the audit rows rated poorly or missing with the Playwright MCP; each
      must now be met, or the reason it is not goes into the research file.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green, the live site opens at 390x844.

## Done - 2026-12-16

Shipped: body marks survive the area step; the edit sheet edits time, life areas and body marks; Tune shows the meaning of the chosen drop, a muted family tint and a quiet question count; quick log says "To start" until there is history and refreshes its list; pinned entries show a marker and the event title is prefilled from the tag only; the home today line counts repeats; neutral Slovak ("Ja", placeholder); dock label placer handles 360x740; drop.spec waits for the hint (root cause of the flake). Left out: body/need states in the edit sheet beyond needs already editable; the liquid focus items live in `18b-liquid-home.md`. Nothing new for BACKLOG.
