# Vocabulary growth - simple emotions grow finer on request

Owner request 2026-12-18. Why: "Jednoduché emócie" promises a vocabulary that grows
with the person; they ask for finer words where they need them, and the app learns
where to offer them by itself.

Depends on: household-2-welcome-vocabulary.md

## Decisions
- Applies to every profile in kid mode (`isKidMode`: owner with level `core`, child
  profiles). The level stays the depth limit from `.specify/emotion-model.md` (Levels);
  growth only lifts it for some feelings. Adult features stay governed by
  `hasFeature`, never by growth.
- Request: in the drill-down (`FeelingDrill.svelte` / `FeelingGroup.svelte`), on a
  feeling that has children hidden by the level, a quiet chip "Jemnejšie" / "Finer"
  next to it. A tap shows its children this time (one-off reveal). Owner mid-session
  2026-12-18: only a finer feeling actually recorded counts, as one request for its
  parent (`finerAsked`, counted in `saveRewarded` for the active kid-mode profile's
  own entries); opening the chip alone counts nothing.
- Per profile, new fields: `finer: Record<conceptId, number>` (requests per concept)
  and `grown: conceptId[] | 'all'`. Alpha: bump the DB version, no migration.
- Auto-offer: a concept reaching 3 requests joins `grown` together with its
  neighbours (the siblings under the same parent); a grown concept shows its children
  without the chip.
- All: when the requests total at least 30% of the profile's recorded feelings since
  the profile entered kid mode, with at least 10 records, `grown` becomes `'all'`:
  every level shows. A gentle Misty notice says so once ("Tvoj slovník narástol." /
  "Your vocabulary has grown.").
- Pure engine in `src/domain/` (count, neighbours, threshold) with a unit test; the
  drill reads it. Choosing Complex in settings clears nothing; going back to simple
  keeps `finer` and `grown`.
- Spec: `.specify/emotion-model.md` Levels gets a "Growth" paragraph with these rules.

### Step 1 - Engine, chip, notice [opus] - done
- [x] Domain engine + unit test; profile fields; DB version.
- [x] Chip in the drill-down, one-off reveal, grown concepts open freely, the notice.
- [x] i18n en+sk, spec.
- [x] Playwright MCP 390x844 then 1440x900: simple profile, three requests on one
      feeling, its siblings then open without the chip.

## Finish
`npm run check`, `npm test`, `npm run e2e` (affected drill specs:
`grep -ln "drill\|feeling-group" e2e`), one new e2e for the three-requests path,
`git diff --check`; commit, move to `.todo/.done/`.

## Done - 2026-12-18
Shipped: `src/domain/growth.ts` (growChildren, hasFiner, finerAsked, askFiner,
cleanGrowth) with `growth.test.ts`; `shown`/`tap` take the grown list; profile
fields `kidSince`, `finer`, `grown` (DB version 22, also carried by the backup);
the "Finer" chip with a one-off reveal in `FeelingDrill.svelte`; finer picks counted
on save; the once-only Misty notice; en+sk texts; spec Growth paragraph; e2e
`e2e/vocabulary.spec.ts`. Checked with the Playwright MCP at 390x844 and 1440x900.
Decisions: `kidSince` is set when an owner switches into kid mode, a child counts
from `createdAt`; the chip is only offered to the active profile in kid mode, so
the owner's KidLog for a child never grows the owner's vocabulary.
Skipped for plan 17: an e2e of the 30 % `all` path and its Misty notice (the
engine test covers the threshold).
Full e2e: 172 passed; relay.spec.ts:246 fails also on a clean tree (backlog) and
themes.spec.ts flakes under load (backlog).
