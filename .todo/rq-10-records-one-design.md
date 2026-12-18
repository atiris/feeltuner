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
- [ ] Audit `#/new/<kind>` for every kind (`Composer.svelte`, `PrivateRecords.svelte`, kinds
      in `src/app/kinds/`, `record-kinds.ts`) against `#/body` (the reference for width and
      card style). One shared record frame: the `#/body` column width, `overflow-x: hidden`
      on the frame, content that can never exceed it (chips wrap, no fixed widths),
      `scrollbar-gutter: stable` on the one vertical scroller so the bar never flickers.
      Keep the parts that already look right; change only what deviates.
- [ ] Every kind ends with the same optional note field (shared component, the one the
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
- [ ] Journal: one list - partner and intimate records and diary pages join the day
      timeline as rows of their own type (delete and one-item share stay on the private
      rows, hidden for kid/guest, gone while locked; type filters hide them, text search
      matches their note), replacing `PrivateRecords`' fold and the separate diary
      section; the note preview on every row (`preview(note)`). Update
      `home-and-records.md` ("private list at the top of the journal").
      Decision for the diary: it stays its text-only sheet (autosave, dictation,
      `.specify/wellbeing.md`) - it is already "only text"; it joins the one list.
- [ ] Layout decision for the frame: `.kind-panel` in `Composer.svelte` is the one scroller
      (`data-own-thumb` + `<ScrollThumb target>`, so no native bar and no gutter at all -
      stronger than `scrollbar-gutter`), `overflow-x: hidden`; an inner column
      `max-width: var(--page-w)` at >= 900 px like `main`; the kinds drop their own
      `max-height/overflow-y/max-width: 26rem` (the nested scrollers were the flicker).
      Shared `NoteField.svelte` (the body page's textarea, NOTE_MAX) bound to
      `composer.context.note` at the end of people, partner, intimate and day; BodyPage
      uses it too.
- [ ] Checks: `npm run check`, data round-trip vitest, `git diff --check`; review subagent on
      the intimate note path.

## Finish
Playwright MCP sk 390x844 then 1440x900: every kind - no horizontal overflow
(`scrollWidth`), width equal to #/body, note saved and shown in the journal. One e2e for a
partner + intimate note into the journal, `npm test`, `npm run e2e`, commit.
`## Done` lists C32 C33 C34.
