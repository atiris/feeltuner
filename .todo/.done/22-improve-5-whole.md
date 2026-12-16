# 22 Review and improve 5/5 - Whole app cohesion

Depends on: 21-improve-4-family.md
Read: `.specify/index.md` and every spec it lists that covers the focus,
`.specify/competitors.md`; the owner's private brief in `../brief/` (read only,
never quote it into git).

## Goal
Check that the owner's requirements in the focus are met as well as they can be,
learn what users of similar apps want, miss and complain about, then make the app
better in that direction while every requirement still holds.
Focus: navigation, liquid feel and motion, performance on weak phones, accessibility, offline/PWA install, reminders without guilt, data ownership, desktop.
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
      and forum threads, app store review summaries and articles about the whole category: app store and Reddit threads on why people stop using mood trackers, privacy complaints, notification fatigue;
      collect at least 15 distinct wishes / complaints with dated source links.
      New competitor facts go to `.specify/competitors.md` with dated sources.
- [x] Write `.research/improve-5.md` (create `.research/index.md` if missing,
      structured like `.specify/`): audit table, user voices grouped by theme, and
      a ranked decision list of 4-8 improvements, each with WHAT, WHY (requirement or
      user voice), how it keeps every requirement, the files it touches and its
      check. Reject ideas that break a principle (local first, no guilt mechanics,
      no therapy claims, liquid is the interface) and say why in one line.
- [x] Update `.specify/` with the accepted WHAT/WHY so later rounds build on it.

Step 1 notes (2026-12-16): audited on the production build (`vite preview`, port 4173)
with the MCP and probe scripts kept out of git in `.e2e/` (`audit5.mjs` axe/offline,
`perf5.mjs` slow 4G + 4x CPU, `idle5.mjs` idle main thread). 7 decisions in
`.research/improve-5.md`. Focus backlog: "Mobile Lighthouse performance" is decision 5;
"Reminder through the relay" is rejected (iOS shows every push, so "only on a day
without a log" cannot hold) - delete both lines in step 2. Specs updated: product.md
(way home, install, desktop keys, relay reminder left out), privacy-sharing.md
(persistent storage, last export, delete everything), architecture.md (lazy locale,
static shell), competitors.md (round 5).

### Step 2 - Implement the decided improvements
- [x] Implement the decision list top-down, plus the focus backlog entries; tick each
      item in `.research/improve-5.md`. EN and SK texts written natively.
- [x] One e2e (`e2e/whole.spec.ts`) for the most important new path; unit tests for any new pure logic.
- [x] Re-run the audit rows (axe e2e clean, offline e2e green; see research notes) rated poorly or missing with the Playwright MCP; each
      must now be met, or the reason it is not goes into the research file.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green, the live site opens at 390x844.

## Done - 2026-12-16

Shipped all seven decisions of `.research/improve-5.md`: home link, focus and titles; persistent storage and last-backup line; delete everything; install section and help topic; lazy language files with a static shell; desktop key hints; main landmark and 44 px help link. Verified: check, 222 unit tests, build, 62 e2e. Nothing left out; the two focus backlog lines were removed (one done, one rejected). Live-site check after deploy was not run here.
