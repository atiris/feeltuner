# S1 - Can a new adult use FeelTuner from first launch to a first week of habits?

Written 2026-12-16 against main at 7e4a7d4.

## Purpose and when to run

Answers one question: does the released app at https://feeltuner.com (or a local
production build) carry a new adult through install, tuning, logging, body marking,
guidance, child logging, guest mode, data export/import and the language switch,
without errors? Re-run after every change to onboarding, tune, quick log, body map,
what-now, profiles, data export/import or i18n, and before each release.

Not destructive: it uses a fresh browser profile and deletes nothing outside it. It
never uses real personal data; all notes are fictional. It never opts in to the AI
model download or the relay.

## Gate

| # | Must be true | How to check | Produced by |
|---|---|---|---|
| G1 | The app is reachable and serves its pages without 404 on assets | open the start page in a fresh profile at 390x844, read console and network | - |
| G2 | The latest `npm run check`, `npm test`, `npm run e2e` are green | CI run on `main` or a local run | - |

Leaves behind: nothing; the profile is discarded.

## Phases

### P01 - Install and first run (10 min)
- S1: Open the app on a phone-sized screen in a fresh profile and go through the first-run introduction, choosing the left hand.
- A01: The introduction is shown once; afterwards the home view appears with a drop, in English.
- A02: Controls meant for the dominant hand sit on the left side.
- A03: The app is installable (manifest valid, service worker registered) and, after one reload, works with the network off.

### P02 - Tune three feelings, one a blend (15 min)
- S1: Tune a pleasant feeling by answering the questions until the drop names it.
- S2: Tune an unpleasant one, then a third one and mix it with the previous into a blend.
- A04: Each tuning ends with a named feeling (or blend) and its short explanation.
- A05: The journal lists all three entries with the right names, newest first.

### P03 - Quick log and body (10 min)
- S1: Quick-log a feeling by searching for a word, adding a fictional note.
- S2: Mark a body sensation on the figure for one entry.
- A06: The quick entry appears in the journal with its note; the body mark is shown on that entry.

### P04 - What now (5 min)
- S1: Ask what to do now for the current feeling and read the guidance.
- A07: Practical steps are shown in English; nothing is sent over the network (network list shows only the app's own files).

### P05 - A child and guest mode (15 min)
- S1: Add a child profile (fictional name), log a feeling for the child in the child-friendly flow.
- S2: Switch to guest mode and try the app, then leave guest mode.
- A08: The child's entry belongs to the child profile only; the adult's journal does not show it.
- A09: Guest entries are gone after leaving guest mode and never appear in any profile.

### P06 - Export and import (10 min)
- S1: Export the data to a file, wipe the app's data, import the file.
- A10: After import all entries from P02-P05 are back with names, notes, body marks and profiles; the child's entry is still only the child's.

### P07 - Slovak (5 min)
- S1: Switch the language to Slovak.
- A11: Every visible text on home, tune, journal, settings is Slovak with correct diacritics, no raw keys or English leftovers; entries keep their meaning; switching back restores English.

## Close-out

Check A01-A11; collect console errors (expected: none) and failed requests (expected: none). Total budget about 70 minutes.

## Known pitfalls

- 2026-12-16: a stale service worker serves old assets after a deploy; unregister it and clear caches before judging.
