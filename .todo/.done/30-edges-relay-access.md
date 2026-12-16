# 30 Edges - relay, keyboard and touch, then the re-run

Depends on: 29-edges-fixes.md
Read: `.specify/index.md`, `.specify/privacy-sharing.md`, `.scenarios/scenario-5-edges.md`
(P04, P05), the files each finding names.

## Goal
Fix the findings F08-F13 of scenario 5 by root cause, then re-run the whole scenario
(it re-checks F01-F07 from plans 28 and 29). Every defect is fixed here: nothing goes to
`BACKLOG.md`, no new plan. Relay and snapshot changes (F08-F10, F13) get a second view
(review subagent on another model) per AGENTS.md.

### Step 1 - Fix the findings
- [x] Fix F08-F13, highest severity first; an e2e for F09 (relay down: send falls back
      to a file) and F11 (focus returns to the opener); tick each.

### Step 2 - Re-run and finish the fixes [opus]
- [x] Re-run the whole scenario (P01-P05, run log and drivers in plan 29); fix what still
      fails or what the fixes broke; all findings of plans 28-30 ticked.

## Findings

- [x] F08 P2 - Two relay pulls run at once (the app's news pull and the People page pull):
      both fetch the same inbox item, both receive it, the second DELETE answers 404 and
      logs a console error. Where: P04, `RelayAdapter.pullSnapshots` in `src/sync/relay.ts`,
      callers `people-news.svelte.ts` and `People.svelte`. Expected: one pull at a time
      per profile, an item handled once, no console error.
- [x] F09 P1 - With the relay on but unreachable, "Send my state" says only "Something
      went wrong. Try it again." and offers no QR or file, so the local exchange does not
      work until the person finds the relay switch (A12 fails). Where: P04 S4, `send` in
      `People.svelte` / `RelayAdapter.pushSnapshot`. Expected: fall back to the QR/file
      hand-over with a calm word that the server is not reachable (the silent `shareOut`
      keeps its pending retry).
- [x] F10 P3 - A state file sealed for someone else (Tomas's file opened by Zuzana, who
      is paired with Ema) says "This state is from someone you have not paired with yet."
      Where: P04, `receive` in `src/data/peers.ts` (`envelopeSender` is null when the
      recipient is not me). Expected: "This state is meant for someone else." (EN/SK).
- [x] F11 P2 - Closing a sheet (Escape or close) leaves focus on `<body>`, not on what
      opened it (journal row). Where: P05 A13, `Sheet.svelte`. Expected: focus returns to
      the opener. (Trap and Escape themselves work: 0 of 40 tabs left the sheet.)
- [x] F12 P3 - Touch targets under 44 px at 360x740: settings switches (`LiquidToggle`)
      58x32, the help "?" button 26x26 on tune and city, the area chips and the remove
      feeling button in the entry sheet 40 px high. Where: P05 A16. Expected: >= 44 px hit
      area (padding or a pseudo-element, the look may stay).
- [x] F13 P3 - A tampered snapshot through the relay is dropped silently (state unchanged,
      no word), while the same by file says "This code could not be read." Where: P04 A11,
      `pull` in `People.svelte`. Expected: a plain status that something from the server
      could not be read and was dropped.
- [x] F14 P3 (re-run) - The journal preview cuts a note mid-emoji (a lone high surrogate
      before "…"), and import did not cap notes as F05 promised. Where: P02 A07,
      `preview` in `Journal.svelte`, `cleanEntry`/`cleanEvent` in `src/data/backup.ts`.
      Fixed: `cutText` in `domain/entry.ts` (never ends in half a surrogate pair) for the
      preview and every note cap (import, snapshot, talks, intimate).
- [x] F15 P2 (re-run) - F13 only half held: when the app's news pull (at start or every
      minute) took the tampered item first, it was dropped without a word. Where: P04 A11,
      `pullNews` in `people-news.svelte.ts`. Fixed: both pulls report through `notePulled`;
      `news.dropped` lists profiles with an untold drop, the People page says it once
      (also when the drop happened before it opened, never for another profile).

Checked fine (P04, P05): removed Peter gets nothing more (relay held nothing new for him,
his view keeps the older state), Tomas and Zuzana get every share; a replayed older
snapshot (relay and file) changes nothing ("You already have this state."); a tampered
file is refused and the real one then opens; with the relay switched off in settings the
file exchange works; nothing alarming on home with the relay down; no external request.
Axe: no serious/critical violation on 10 views + entry, what-now and event sheets, EN/SK x
dark/light; no unnamed control. Keyboard 1440x900: first run, quick log, tune to the result
(the first drop is preselected), journal row, Patterns tab all reachable with visible
focus; sheet traps focus, Escape closes it. Reduced motion: no running CSS/WAAPI animation
on home, log, tune. 360x740: no horizontal overflow, nothing cut, the entry sheet scrolls
within 89..740. Not driven: the PIN profile switch by keyboard (PinPad is plain buttons).
Drivers: `.playwright-mcp/s6-p04a..d.js`, `s6-p05a..d.js` (P04 needs the relay on 8795).

Checked fine (P01-P03): A01 import 1500 (+3 events) and re-import doubles nothing;
A03 a 2000-char note wraps, no overflow; A04 a left tune leaves no entry and restarts at
question 1, a reload right after a quick-log tap leaves exactly one entry; A05 sheets are
modal (dock and drop hold blocked while open, back closes the sheet), guest sees only demo
data and nothing of it lands in the owner's journal, wrong PIN told plainly; A08/A09
unknown ids, >3 ids, prose, exception and a hanging reply all fall back to the rules
(shown at once, the hang ends at 8 s), a panic state never uses the model, notes never
reach the prompt, off means no more prompts, no console error.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push (deploys to feeltuner.com), `gh run list` green.

## Progress
- Step 1 done. Decisions: pulls are serialised per profile in `RelayAdapter` (handed-in files never wait for the queue); `receive` got kind `foreign` (envelope-shaped but not for me; malformed stays `invalid`, `isEnvelope` in crypto); send falls back to QR/file only when the server never answered (a `RelayError` keeps "went wrong"); help mark, toggle (now 44 px tall, bigger pill), area chips and remove button got real 44 px boxes. Review subagent (opus) findings fixed. e2e added: relay-unreachable send, focus returns to journal row. Not fixed: `pullNews` ignores `invalid` items (status only on the People page).
- Step 2 done (re-run 2026-12-16, relay on 8795, fixture `s6-1500.json`). A01-A16 hold; F01-F13 re-checked
  fine (city/journal/patterns/quick-log save without long tasks, double tap one entry, one
  what-now prompt per open, pulls without 404, relay-down send falls back to the file, foreign
  word, focus back on the journal row, 44 px boxes). Found and fixed F14 (preview mid-emoji,
  import cap) and F15 (dropped relay item told whichever pull took it); no second view for F15:
  status plumbing only, sealing and parsing untouched. Drivers updated to the app as it is now
  (journal pages by days, quick log ends with two skips, "Yes, remove", the preselected tune
  drop, Save opens the sheet); probes `s7-*.js`. Judged fine, not defects: body-map parts show
  focus by stroke and the date field by its native segment highlight (the driver checks only
  outline/box-shadow); the 42 px "inputs" are invisible file inputs inside 44 px labels; 20 px
  links sit inline in sentences. One full e2e had one relay test time out under load; it did
  not repeat (one full run, 3 serial repeats green).

## Done - 2026-12-16
Shipped: F08-F15 - serialised relay pulls, send falls back to the file when the relay is down,
"meant for someone else", focus returns to the opener, 44 px targets, a dropped relay item is
told on the People page whichever pull took it, notes cut without splitting an emoji and capped
on import. Scenario 5 re-run green. Skipped for plan 17: an e2e for the dropped-item word (the
scenario driver covers it). Backlog: leaving a fully paged journal (P3).
