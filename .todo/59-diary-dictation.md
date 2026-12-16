# 59 - Personal diary with in-app dictation

Spec: `.specify/wellbeing.md` (Personal diary). Critical: intimate diary privacy - run
the review subagent (AGENTS.md) on the storage and the speech part, fix confirmed findings.

Depends on: 55-partner-profile-lock.md
Parallel: yes
Touches: `src/domain/entry.ts`, `src/domain/profile.ts`, `src/domain/journal.ts`, `src/data/private-store.ts`, `src/data/private-store.test.ts`, `src/data/backup.ts`, `src/data/backup.test.ts`, `src/data/db.ts`, `src/ai/suggest.test.ts`, `src/app/kinds/DiaryRecord.svelte`, `src/app/dictation.svelte.ts`, `src/app/Composer.svelte`, `src/app/Journal.svelte`, `src/app/JournalEntries.svelte`, `.specify/wellbeing.md`, `.specify/privacy-sharing.md`, `e2e/diary.spec.ts`
Touch notes: `src/domain/entry.ts` (kind `diary`), `src/data/` (sealed via `src/data/private-store.ts` from plan 55, backup), new `src/app/kinds/DiaryRecord.svelte`, new `src/app/dictation.svelte.ts`, `src/app/Composer.svelte`, `src/app/Journal.svelte`, `src/app/JournalEntries.svelte`, `src/domain/profile.ts` (feature `diary`), locales, `.specify/wellbeing.md`, `.specify/privacy-sharing.md`, tests.

### Step 1 - Diary kind, sealed storage, search, dictation [opus]
- [ ] Kind `diary`: free text only (max 20 000 chars), no ratings, no feelings, no
      share level (always private). The text is sealed with the profile key
      (`private-store`); a profile without a PIN keeps it unencrypted and the diary says
      so once with a link to set a PIN. Never in snapshots, shares, kid or guest views,
      never in any model input (assert in the prompt builder test). Backup carries it
      sealed as it is stored. Feature `diary` in Fine-tuning (default on for adults,
      off and hidden for kids).
- [ ] Editor: the composer's diary type opens a full-height glass sheet above Misty
      with the text area; autosave every 2 s while typing and on close; the journal
      lists diary entries with the first line and a lock glyph; search in the journal
      matches diary text while the profile is unlocked (decrypt in memory only).
- [ ] Dictation: verify the current browser API for on-device speech recognition
      (Web Speech API `processLocally` / `SpeechRecognition.available()` and
      `install()` in Chrome, checked with dated primary sources) and record the
      finding in `wellbeing.md` (Personal diary) with the date. A microphone bead in the
      editor is shown **only** when on-device recognition for the profile language is
      available (or installable: then the first tap asks to download the language pack,
      browser-owned); it never falls back to server recognition. Tap starts, tap stops,
      interim text shows greyed, final text is inserted at the caret; the keyboard is
      not opened. Without on-device support no bead; a one-line hint points to the
      keyboard's own dictation.
- [ ] `privacy-sharing.md`: a diary paragraph (sealed, never shared, never to a model).
- [ ] Review subagent on the diff; fix confirmed findings.
- [ ] Check: unit tests (seal round trip with diary text, prompt builder never sees
      diary text, backup round trip); e2e: write a diary entry, lock, unlock, find it by
      a word in the journal; dictation stubbed in e2e (fake `SpeechRecognition` with
      `processLocally`) shows the bead and inserts text, without it no bead;
      Playwright MCP 390x844.

## Finish
`npm run check`, `npm test`, `npm run e2e -- diary journal`, `git diff --check`; move to
`.todo/.done/`.
