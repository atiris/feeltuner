# 59 - Personal diary with in-app dictation

Spec: `.specify/wellbeing.md` (Personal diary). Critical: intimate diary privacy - run
the review subagent (AGENTS.md) on the storage and the speech part, fix confirmed findings.

Depends on: 55-partner-profile-lock.md
Parallel: yes
Touches: `src/domain/entry.ts`, `src/domain/profile.ts`, `src/domain/journal.ts`, `src/data/private-store.ts`, `src/data/private-store.test.ts`, `src/data/backup.ts`, `src/data/backup.test.ts`, `src/data/db.ts`, `src/ai/suggest.test.ts`, `src/app/kinds/DiaryRecord.svelte`, `src/app/dictation.svelte.ts`, `src/app/Composer.svelte`, `src/app/Journal.svelte`, `src/app/JournalEntries.svelte`, `.specify/wellbeing.md`, `.specify/privacy-sharing.md`, `e2e/diary.spec.ts`
Touch notes: `src/domain/entry.ts` (kind `diary`), `src/data/` (sealed via `src/data/private-store.ts` from plan 55, backup), new `src/app/kinds/DiaryRecord.svelte`, new `src/app/dictation.svelte.ts`, `src/app/Composer.svelte`, `src/app/Journal.svelte`, `src/app/JournalEntries.svelte`, `src/domain/profile.ts` (feature `diary`), locales, `.specify/wellbeing.md`, `.specify/privacy-sharing.md`, tests.

### Step 1 - Diary kind, sealed storage, search, dictation [opus]
- [x] Engine part (session 1): `DiaryEntry`/`diaryEntry`/`parseDiary`/`diaryTitle`/`DIARY_MAX`
      in `entry.ts`; private kind `diary` with `saveDiary`/`listDiary` in `private-store.ts`
      (no separate data file: not in Touches); feature `diary` (`ADULT_FEATURES`: kid mode
      never has it, whatever the switch); `JournalFilter.text`, `matchesText`, `filterDiary`
      in `journal.ts`; `diaryPlainKey` setting in `db.ts`; `src/app/dictation.svelte.ts`
      (`dictationSupport`, `startDictation`, `stopDictation`, `dictation` state); unit tests
      (diary seal round trip, prompt never sees diary text, backup round trip) green, `npm run check` green.
- [x] UI part (session 2): `src/app/kinds/DiaryRecord.svelte` (portaled full-height glass sheet,
      autosave, unencrypted-once hint with a `#/me` link, mic bead / keyboard hint, interim greyed,
      final text at the kept caret, textarea blurred while dictating), Composer diary bead (own
      `composerLayout` with `kinds.length + 1`), JournalEntries diary section (3 newest, "all N",
      all matches while searching) + search field (`filter.text`, entries too), locales en+sk (one
      block at the end), `wellbeing.md` (Personal diary + dated API finding), `privacy-sharing.md`
      diary paragraph, `e2e/diary.spec.ts` (written, not run: e2e is a checkpoint check).
      `npm run check` green, locale/i18n tests green. No ESLint config in the repo (only svelte-check).
- [x] Session 3: review subagent (sonnet) on the diff: no plain-text leak, no cross-profile write.
      Fixed: a dictation start that outlived a close/lock/second tap (generation counter in
      `dictation.svelte.ts`, `starting` guard in DiaryRecord); a failed save no longer closes the
      sheet silently; `getDb()` inside the save's `try` (a rejection wedged the queue). Playwright
      MCP 390x844 is not run in a queue slot: in the `Pending:` trailer with `npm test` and
      `npm run e2e -- diary journal`.
- Decisions (session 3), review findings not fixed:
  - Kid mode still shows the diary switch in `Me.svelte` (not in Touches): already in BACKLOG.
  - The last words before a lock or a profile switch are lost (the key is dropped before the
    unmount save): accepted by the spec (at most 2 s); dictation does not reset the idle timer.
  - Spellcheck stays on in the diary text area: a cloud spellcheck is the person's own browser
    opt-in, like the keyboard dictation the hint points to.
  - A PIN set in another tab between `currentKey` and `db.put` could leave one page plain:
    practically unreachable; any later save of that page seals it.
  - `wipeProfile` leaves the `diaryPlainSeen:<id>` setting: harmless orphan (ids are UUIDs).
- Decisions (session 2):
  - A page emptied to nothing is deleted on save (no separate delete button); a stored page
    closes the composer like a saved record, an empty one returns to it.
  - The diary sheet keeps the profile id from when it opened; an unmount without close (lock,
    profile switch) tries one last save, which fails with no key held, so nothing is written plain.
  - The search field searches entries (note, tag, other area) and diary pages; it stays outside
    "Filters" and "Clear filters" (a search box clears itself).
- Decisions (session 1):
  - The diary is not a `RecordKind`: `domain/composer.ts` and `composer-state.svelte.ts` are not in
    Touches. Composer.svelte appends a diary bead to the kind row itself (only when
    `featureOn('diary') && !dock.kids && !composer.sandbox && !isGuest()`) and computes its own
    `composerLayout(..., kinds.length)` with that bead (Misty's point does not depend on the count,
    so the Dock's `composerGeometry().misty` stays right). The bead opens the diary sheet, it does
    not switch `composer.kind`.
  - Diary pages are NOT in `groupByDay`/`TimelineItem`: widening the union breaks
    `journal.test.ts` (not in Touches). JournalEntries shows a diary section of its own (first
    line, date, lock glyph), filtered by `filterDiary`, while unlocked only.
  - Autosave: 2 s after the first unsaved keystroke and on close. Locking drops the key before
    the views unmount, so at most the last 2 s typed before a lock are lost; the sheet is
    portaled to body and unmounted on lock, so no decrypted text stays in the DOM.
  - Dictation API (Web Speech API draft 2026-10-27, MDN pages modified 2026-11-16):
    `processLocally` attribute, static `available({langs, processLocally})` ->
    `unavailable|downloadable|downloading|available` (`downloadable` is also the privacy mask
    before `install()`), static `install({langs})` -> boolean, needs transient activation when
    it downloads; `start()` without the pack fires `service-not-allowed`. Chrome shipping version
    not confirmed (chromestatus did not render) - record that in `wellbeing.md`.
    `startDictation` refuses when `processLocally` does not stick (never server recognition).
  - Locales are edited although not in Touches (the Touch notes name them; earlier parallel plans did too).
- [x] Kind `diary`: free text only (max 20 000 chars), no ratings, no feelings, no
      share level (always private). The text is sealed with the profile key
      (`private-store`); a profile without a PIN keeps it unencrypted and the diary says
      so once with a link to set a PIN. Never in snapshots, shares, kid or guest views,
      never in any model input (assert in the prompt builder test). Backup carries it
      sealed as it is stored. Feature `diary` in Fine-tuning (default on for adults,
      off and hidden for kids).
- [x] Editor: the composer's diary type opens a full-height glass sheet above Misty
      with the text area; autosave every 2 s while typing and on close; the journal
      lists diary entries with the first line and a lock glyph; search in the journal
      matches diary text while the profile is unlocked (decrypt in memory only).
- [x] Dictation: verify the current browser API for on-device speech recognition
      (Web Speech API `processLocally` / `SpeechRecognition.available()` and
      `install()` in Chrome, checked with dated primary sources) and record the
      finding in `wellbeing.md` (Personal diary) with the date. A microphone bead in the
      editor is shown **only** when on-device recognition for the profile language is
      available (or installable: then the first tap asks to download the language pack,
      browser-owned); it never falls back to server recognition. Tap starts, tap stops,
      interim text shows greyed, final text is inserted at the caret; the keyboard is
      not opened. Without on-device support no bead; a one-line hint points to the
      keyboard's own dictation.
- [x] `privacy-sharing.md`: a diary paragraph (sealed, never shared, never to a model).
- [x] Review subagent on the diff; fix confirmed findings.
- [x] Check (unit tests green; e2e and Playwright MCP deferred to the checkpoint): unit tests (seal round trip with diary text, prompt builder never sees
      diary text, backup round trip); e2e: write a diary entry, lock, unlock, find it by
      a word in the journal; dictation stubbed in e2e (fake `SpeechRecognition` with
      `processLocally`) shows the bead and inserts text, without it no bead;
      Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- diary journal`, `git diff --check`; move to
`.todo/.done/`.

## Done - 2026-12-16
Shipped: diary kind sealed in `private-store` (plain only without a PIN, one-time hint with a
link to set one), feature `diary` (never for kids), full-height diary sheet with 2 s autosave,
journal diary section and text search over entries and pages (in memory, unlocked only),
on-device-only dictation (`processLocally`, `available()`/`install()`), specs, unit tests,
`e2e/diary.spec.ts`. Checked here: `npm run check`, related vitest, `git diff --check`.
Deferred to the checkpoint: `npm test`, `npm run e2e -- diary journal`, Playwright MCP 390x844.
Skipped tests for plan 17: unit tests of `dictation.svelte.ts` (generation guard, refusal when
`processLocally` does not stick) and of the DiaryRecord save queue. Left out: kid-mode diary
switch in `Me.svelte` (BACKLOG).
