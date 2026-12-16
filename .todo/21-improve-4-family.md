# 21 Review and improve 4/5 - Kids, profiles and first run

Depends on: 20-improve-3-insight.md
Read: `.specify/index.md` and every spec it lists that covers the focus,
`.specify/competitors.md`; the owner's private brief in `../brief/` (read only,
never quote it into git).

## Goal
Check that the owner's requirements in the focus are met as well as they can be,
learn what users of similar apps want, miss and complain about, then make the app
better in that direction while every requirement still holds.
Focus: kid mode, child profiles and "log for a child", guest mode, PIN, onboarding, help center, Slovak texts.
Rules for this plan: nothing goes to `BACKLOG.md`; everything found in the focus is
fixed here. Before step 2, take every `BACKLOG.md` entry that touches the focus,
fix it in step 2 and delete its line. Earlier rounds' `.research/improve-*.md` are
read first so no improvement is repeated or undone.

### Step 1 - Audit and research [opus]
- [ ] Requirement audit: for each requirement in the focus (brief + specs) drive the
      app with the Playwright MCP at 390x844 (then 1440x900) as a real user and rate
      it: met / met poorly / missing, with the concrete reason (taps, time, clarity,
      liquid feel, SK wording, privacy).
      Progress: 390x844 rows for first run, kid mode, kid Tune, kid log, child profile,
      help and Slovak are in `.research/improve-4.md`. Still open: drive guest mode and
      the PIN pad (set, wrong PIN, lockout, change) at 390x844, then first run, kid log
      and profiles at 1440x900; add their rows. Dev server on this machine runs at
      127.0.0.1:5180 (another vite holds the lock; reuse it).
- [x] User voices: WebSearch (several queries in one turn) and read reviews, Reddit
      and forum threads, app store review summaries and articles about children emotion apps and family tools (Mightier, Breathe Think Do, Mood Meter, Moshi, Kiddo and similar);
      collect at least 15 distinct wishes / complaints with dated source links.
      New competitor facts go to `.specify/competitors.md` with dated sources.
      Done 2026-12-16: 21 voices grouped by theme; Reddit returned nothing and no
      separate "Kiddo" app exists (HeyKiddo used).
- [ ] Write `.research/improve-4.md` (create `.research/index.md` if missing,
      structured like `.specify/`): audit table, user voices grouped by theme, and
      a ranked decision list of 4-8 improvements, each with WHAT, WHY (requirement or
      user voice), how it keeps every requirement, the files it touches and its
      check. Reject ideas that break a principle (local first, no guilt mechanics,
      no therapy claims, liquid is the interface) and say why in one line.
- [ ] Update `.specify/` with the accepted WHAT/WHY so later rounds build on it.

### Step 2 - Implement the decided improvements
- [ ] Implement the decision list top-down, plus the focus backlog entries; tick each
      item in `.research/improve-4.md`. EN and SK texts written natively.
- [ ] One e2e for the most important new path; unit tests for any new pure logic.
- [ ] Re-run the audit rows rated poorly or missing with the Playwright MCP; each
      must now be met, or the reason it is not goes into the research file.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green, the live site opens at 390x844.
