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
- [ ] Data: a `note?: string` on every record kind that lacks it (alpha: no migration, bump
      DB version); backup/import round trip carries it (`src/data/backup.ts`); the journal
      shows the note on every entry type in one list.
- [ ] Checks: `npm run check`, data round-trip vitest, `git diff --check`; review subagent on
      the intimate note path.

## Finish
Playwright MCP sk 390x844 then 1440x900: every kind - no horizontal overflow
(`scrollWidth`), width equal to #/body, note saved and shown in the journal. One e2e for a
partner + intimate note into the journal, `npm test`, `npm run e2e`, commit.
`## Done` lists C32 C33 C34.
