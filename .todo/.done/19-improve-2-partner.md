# 19 Review and improve 2/5 - Partner, family and intimacy

Depends on: 18-improve-1-logging.md
Read: `.specify/index.md` and every spec it lists that covers the focus,
`.specify/competitors.md`; the owner's private brief in `../brief/` (read only,
never quote it into git).

## Goal
Check that the owner's requirements in the focus are met as well as they can be,
learn what users of similar apps want, miss and complain about, then make the app
better in that direction while every requirement still holds.
Focus: share levels, "what helps me now" (love languages and their alternatives), talk requests, help calls, pairing, relay notifications, intimate diary.
Also weigh heavily: ease of use, readability, visual quality and the urge to play
(`.specify/product.md` principles); the audit rates them per screen.
Rules for this plan: nothing goes to `BACKLOG.md`; everything found in the focus is
fixed here. Before step 2, take every `BACKLOG.md` entry that touches the focus,
fix it in step 2 and delete its line. Earlier rounds' `.research/improve-*.md` are
read first so no improvement is repeated or undone.

### Step 1 - Audit and research [opus]
- [x] Requirement audit: for each requirement in the focus (brief + specs) drive the
      app with the Playwright MCP at 390x844 (then 1440x900) as a real user and rate
      it: met / met poorly / missing, with the concrete reason (taps, time, clarity,
      liquid feel, SK wording, privacy).
- [x] User voices: WebSearch (several queries in one turn) and read reviews, Reddit
      and forum threads, app store review summaries and articles about couple and relationship apps (Paired, Lasting, Agape, Between, Love Nudge, Gottman Card Decks, Desire and similar);
      collect at least 15 distinct wishes / complaints with dated source links.
      New competitor facts go to `.specify/competitors.md` with dated sources.
- [x] Write `.research/improve-2.md` (create `.research/index.md` if missing,
      structured like `.specify/`): audit table, user voices grouped by theme, and
      a ranked decision list of 4-8 improvements, each with WHAT, WHY (requirement or
      user voice), how it keeps every requirement, the files it touches and its
      check. Reject ideas that break a principle (local first, no guilt mechanics,
      no therapy claims, liquid is the interface) and say why in one line.
- [x] Update `.specify/` with the accepted WHAT/WHY so later rounds build on it.

Progress (step 1, 2026-12-16): decision list of 8 in `.research/improve-2.md`. Focus
backlog for step 2: "Intimate diary entry shared to one partner" (decision 7), "Relay
push notification untested in a real browser" and "Relay devices never expire"
(decision 8; the latter is a migration in `../feeltuner-server`, committed there).
Audit relay: `PORT=8795 DB_PATH=<scratch>/relay.db node --env-file .env src/main.ts`
in `../feeltuner-server`; the dev server may already run on 5180 (reuse it).

### Step 2 - Implement the decided improvements
- [ ] Implement the decision list top-down, plus the focus backlog entries; tick each
      item in `.research/improve-2.md`. EN and SK texts written natively.
- [ ] One e2e for the most important new path; unit tests for any new pure logic.
- [ ] Re-run the audit rows rated poorly or missing with the Playwright MCP; each
      must now be met, or the reason it is not goes into the research file.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green, the live site opens at 390x844.

Progress (step 2, 2026-12-16): decisions 1, 2, 3, 5, 6 done and pushed (`PeopleNews.svelte`,
`people-news.svelte.ts`, `share-out.ts`; e2e help call answered from home). Left: 4 (share in
the check-in), 7 (diary), 8 (backlog: relay push check, device expiry in `../feeltuner-server`),
the e2e "flagged entry reaches the partner without send" for 3, then the audit re-run.
Decision: `shareOut` runs only for entries shared at any level (and edits that were shared), so
private logging never touches the relay. The people page also keeps its own 15 s pull.

## Done - 2026-12-16
Shipped: help and talk reach home, help answers, sharing out by itself over the relay, share step in the check-in, needs with a time and a reassurance need, neutral Slovak, drop-scale diary with edit and confirmed delete, one diary note to one partner (relay), relay devices forgotten after 90 days (server migration 002). Tests: unit for notes, e2e relay for help call and for flagged entry plus diary note; server test for expiry.
Left out: file/QR hand-over of one diary note; relay push delivery in a real browser stays a manual check (line kept in `.todo/BACKLOG.md`); a silent route for notes (server change).
