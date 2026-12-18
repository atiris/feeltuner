# rq-10 - Every record kind: one width, one design, a note on each, one journal

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C32 C33 C34.
Owner (2026-12-18): "Do intímneho denníka má byť možnosť zapísať aj textovú poznámku - tak ako do
každého ďalšieho záznamu - všetky tieto záznamy majú skončiť v jednom denníku, len sú to zápisy
rôznych typov. Zápis Denník je zasa len text. Tieto zápisy tu #/new/people... ľudia partner
intímne a podobne - nie sú dizajnovo správne, preblikáva mi tam posuvník raz horizontálny, raz
vertikálny, nemajú možnosť pridať poznámku k zápisu, .. všetko to má byť konštantnej šírky (ako
#/body) a rovnakého dizajnu (pozor, nepokaz mi dizajn kde je to už dobré)."

Spec: `home-and-records.md` (record kinds, journal). Critical area (intimate privacy): the
note of an intimate record is stored and shown exactly like the intimate record itself
(same encryption and visibility); second-view review subagent on that part.

### Step 1 - Layout and notes [opus]
- [x] Audit `#/new/<kind>` for every kind (`Composer.svelte`, `PrivateRecords.svelte`, kinds
      in `src/app/kinds/`, `record-kinds.ts`) against `#/body` (the reference for width and
      card style). One shared record frame: the `#/body` column width, `overflow-x: hidden`
      on the frame, content that can never exceed it (chips wrap, no fixed widths),
      `scrollbar-gutter: stable` on the one vertical scroller so the bar never flickers.
      Keep the parts that already look right; change only what deviates.
- [x] Every kind ends with the same optional note field (shared component, the one the
      feeling record uses). Diary kind = this note field only, nothing else.
- [x] Data: `note?` on `PartnerEntry` and `IntimateEntry` (`cleanNote` in `domain/entry.ts`);
      people and day entries fill their existing `note`. Saves take `composer.context.note`
      (the feeling record's note, one per composer sitting); `openDay` reloads a rated day's
      note into it. Decisions: the note lives inside the sealed JSON of the private record,
      so it is encrypted exactly like the record and needs no schema change and no DB
      bump; the backup carries the sealed box as is. A share never carries text: received
      intimate records go through `intimateRatings` (no note). Tests: intimate/partner
      sealed round trip, backup import, talks drop the note.
      Not yet: no field to type it outside the feeling record (next bullet).
- [x] Journal: one list - partner and intimate records and diary pages join the day
      timeline as rows of their own type (delete and one-item share stay on the private
      rows, hidden for kid/guest, gone while locked; type filters hide them, text search
      matches their note), replacing `PrivateRecords`' fold and the separate diary
      section; the note preview on every row (`preview(note)`). Update
      `home-and-records.md` ("private list at the top of the journal").
      Decision for the diary: it stays its text-only sheet (autosave, dictation,
      `.specify/wellbeing.md`) - it is already "only text"; it joins the one list.
- [x] Layout decision for the frame: `.kind-panel` in `Composer.svelte` is the one scroller
      (`data-own-thumb` + `<ScrollThumb target>`, so no native bar and no gutter at all -
      stronger than `scrollbar-gutter`), `overflow-x: hidden`; an inner column
      `max-width: var(--page-w)` at >= 900 px like `main`; the kinds drop their own
      `max-height/overflow-y/max-width: 26rem` (the nested scrollers were the flicker).
      Shared `NoteField.svelte` (the body page's textarea, NOTE_MAX) bound to
      `composer.context.note` at the end of people, partner, intimate and day; BodyPage
      uses it too.
      Done: `NoteField.svelte` (textarea + NoteCount) ends people, partner, intimate and day
      (`data-testid="record-note"`) and the body page; the kinds lost their own scroller and
      26rem cap; `.kind-col` is the #/body column. Journal: `groupByDay` takes private records
      and diary pages (`TimelineItem` kinds `private`, `page`), `filterPrivate` like
      `filterDiary` (type filters hide, text searches the note); `JournalEntries` loads them
      with an epoch and clears them on lock; `PrivateRecords.svelte` became `PrivateActions.svelte`
      (share + delete on the row; share outcome is now a toast, no inline status). The "all N
      pages" cap of the diary section went with the section (the day paging covers it); keys
      `private.title`, `diary.all` removed. `DIARY_ICON` moved to `record-kinds.ts`.
      e2e: private-records (partner + intimate note in the journal, search, lock), diary, relay share.
- [x] Checks: `npm run check`, `npm test`, journal vitest, affected e2e green (relay backup
      e2e fails on HEAD too - already in BACKLOG).
- [x] Review subagent (different model) on the intimate note path: `domain/intimate.ts`,
      `record-log.ts`, `JournalEntries.svelte` load/lock, `PrivateActions.svelte` share.
- [x] Playwright MCP check below (Finish), fix what it finds.

## Finish
Playwright MCP sk 390x844 then 1440x900: every kind - no horizontal overflow
(`scrollWidth`), width equal to #/body, note saved and shown in the journal. One e2e for a
partner + intimate note into the journal, `npm test`, `npm run e2e`, commit.
`## Done` lists C32 C33 C34.

## Done - 2026-12-18
C32 C33 C34. Shipped: one record column (`.kind-panel` is the one scroller with its own thumb,
`.kind-col` is the #/body width); a shared `NoteField` ends people, partner, intimate and day
records and the body page; the note of partner and intimate records sits inside their sealed
JSON (no schema change); one journal list with private records and diary pages as rows of
their own type (`PrivateActions` on the row; the type filter hides them, text search finds
their note); the diary stays a text-only sheet.
Review (Sonnet second view, intimate note path): sealing, lock/kid/guest visibility, share
allowlist, backup and profile isolation all hold. Only nits were found (unreadable sealed
records are dropped silently, as before). No fixes needed.
Playwright MCP (sk, 390x844 and 1440x900): people/partner/intimate/day have 0 px horizontal
overflow, column and note width equal the #/body note (357.75 / 844.8 px), a day note saved
from the composer shows in the journal, no console errors. The partner and intimate notes in
the journal are covered by the e2e `private-records.spec.ts`.
Checks: `npm run check`, `npm test` (802), `npm run e2e`: 171 passed; failures are the known
relay backup spec (BACKLOG P2) and the flaky offline smoke (BACKLOG P3, 6/6 green on rerun).
Skipped tests for plan 17: unit tests of `NoteField`, a kid/guest e2e of the journal rows, a
visual test of the one scroller.
