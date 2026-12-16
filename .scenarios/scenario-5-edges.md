# S6 - Does FeelTuner hold up at its edges: a big history, broken flows, hostile input, every way of using it?

Written 2026-12-16 against main at b58d5af.

## Purpose and when to run

Answers one question: does the app stay smooth, correct and private when it is pushed
past the ordinary path - years of history in one import, flows cut off half way, double
taps and odd text, three paired people with one removed and a forged or replayed
snapshot, a keyboard instead of a finger, a screen reader, reduced motion, dark and
light themes, a small phone, and smart suggestions on and off with a model that answers
nonsense? S1-S5 (`first-week.md` ... `scenario-4-month.md`) cover ordinary use; this one
covers the edges of the same promises.

Re-run after changes to the journal, city or stats rendering (performance), the entry
sheet and tune flow (interrupts), profiles and PIN, pairing, snapshot sealing or the
relay, keyboard focus and ARIA, themes, motion, the small-phone layout, and the AI
output validation; and before each release.

Not destructive: fresh browser contexts, discarded afterwards; a throwaway relay
database. Fictional people and data only (owner "Ema", paired "Tomas", "Zuzana",
"Peter"). Never opts in to the real AI model download: the model is a stand-in for the
browser's built-in model (Prompt API) injected before the page loads.

## Gate

| # | Must be true | How to check | Produced by |
|---|---|---|---|
| G1 | A production build of this commit is served locally without 404 on assets | open the start page in a fresh context at 390x844, read console and network | - |
| G2 | The private relay `../feeltuner-server` starts locally with a throwaway database and answers `/healthz` (P04 only) | one request to `/healthz` | - |
| G3 | A generated plain export with 1500 fictional entries over about two years (every family, areas, body marks, notes of up to 2000 characters, emoji, EN and SK notes, a few key events) | the file parses and counts 1500 entries | - (generated per run, seed in the run log) |

Leaves behind: nothing; all contexts and the relay database are discarded.

Simulated time: the browser clock (`page.clock`) is set to Wednesday 2026-12-02 and moves
over four days (one phase group per day); the history in G3 ends the day before.

## Phases

### P01 - Day 1: a big history arrives (20 min)
- S1: In a fresh phone-sized context Ema goes through the introduction in Slovak, then
  imports the 1500-entry export.
- S2: She scrolls the whole journal to its oldest entry and back, opens an entry from
  last year, opens the city and switches its weeks, opens stats for the month and the
  whole range, and logs one quick moment.
- A01: The import reports 1500 entries and the journal counts match; nothing doubled when
  the same file is imported a second time.
- A02: No long task over 100 ms while scrolling the journal, switching city weeks or
  stats ranges (measured with a long-task observer); every view's first paint after a
  tap within 1 s; a quick log with 1500 entries still at most 10 s and about 5 taps.
- A03: A note of 2000 characters with emoji shows whole in the entry (wraps, no overflow
  past the screen edge); emoji survive the round trip unchanged.

### P02 - Day 2: broken flows (25 min)
- S1: Ema starts a tune and leaves after the second question (back, home, another view),
  starts again; starts a quick log and reloads while the save is in flight; opens the
  entry sheet and switches profile (to a guest and back, with a PIN) while it is open;
  double taps every save, done and delete she meets; types a 5000-character note and a
  note of only emoji; switches the language mid-flow.
- A04: A left tune leaves no half entry and the next tune starts at its first question;
  a reload mid-save leaves exactly zero or one entry, never two, never a broken one.
- A05: Switching profile with a sheet open closes the sheet; nothing of the owner shows
  to the guest (journal, sheet text, city, people) and nothing of the guest lands in the
  owner's journal.
- A06: A double tap saves once, deletes once, and never opens two sheets.
- A07: Over-long notes are capped or accepted with a visible limit, never silently cut
  mid-character; EN and SK texts in every flow, no raw key.

### P03 - Day 2 evening: smart suggestions (15 min)
- S1: With the stand-in model on, Ema opens what-now on several states: no entries, a
  panic-like state, a mixed blend, a body-only entry. The stand-in answers in turn: a
  valid pick, unknown ids, more than three ids, urgency "none" for panic, prose instead
  of JSON, an exception, and a reply that never comes. Then she turns smart suggestions
  off.
- A08: Every odd answer falls back to the rules or is cleaned to known ids (at most three);
  a safety state is never downgraded by the model; no text the model wrote reaches the
  screen; a reply that never comes ends in the rules within a few seconds; no console
  error. Off means the stand-in is never called again.
- A09: The model input holds no note or free text (checked in what the stand-in received).

### P04 - Day 3: three people, one removed (25 min)
- S1: Ema pairs with Tomas, Zuzana and Peter (three more contexts) through the relay and
  shares a feeling; each sees it.
- S2: Ema removes Peter, then shares again.
- S3: A snapshot Ema sent earlier is delivered again (replayed) to Tomas, and a copy with
  changed bytes (tampered) is delivered to Zuzana, by file and through the relay.
- S4: The relay goes off (unreachable); Ema and Tomas exchange state by file.
- A10: Tomas and Zuzana see the new share; Peter receives nothing after the removal (his
  view still shows the older state, and the relay holds nothing new for him).
- A11: The replayed snapshot does not replace the newer state; the tampered one is
  rejected with a plain message and changes nothing; no console error.
- A12: With the relay off, the file exchange still delivers; the app says nothing
  alarming about the relay beyond its settings status.

### P05 - Day 4: keyboard, screen reader, motion, themes, small phone (30 min)
- S1: On desktop 1440x900 Ema uses only the keyboard: menu, quick log, tune to the end,
  the entry sheet, journal, city, stats, people, settings, profile switch with a PIN.
- S2: An accessibility scan (axe) runs on every main view and every open sheet, in EN and
  SK, with dark and with light system themes.
- S3: With reduced motion on, she logs and tunes; then on a 360x740 phone she walks the
  same views.
- A13: Every control is reachable and operable by keyboard with a visible focus; a sheet
  traps focus and Escape closes it, focus returns to what opened it.
- A14: Axe reports no serious or critical violation; every button, switch and input has a
  name in both languages.
- A15: Reduced motion: no continuous animation runs, the drop still answers with a
  colour change; both themes keep text readable (axe contrast) and the liquid visible.
- A16: At 360x740 nothing overflows horizontally, no control is cut off or below 44 px,
  the dock and sheets fit.

## Close-out

Check A01-A16; collect console errors (expected: none) and requests to anything but
the local site and the local relay (expected: none). Close all contexts, stop the relay.
Total budget about 2 h.

## Appendix (2026-12-16, orientation only, expected to go stale)

- Preview: `npm run build`, then `npm run preview -- --port 4180 --strictPort`.
- Import format: plain export `{"format":"feeltuner-export","v":1,"profiles":[],"entries":[]}`
  (`src/data/backup.ts`); a received snapshot is checked in `receive` in `src/data/peers.ts`.
- The AI stand-in: `window.LanguageModel = { availability, create }` as in `e2e/ai.spec.ts`.
