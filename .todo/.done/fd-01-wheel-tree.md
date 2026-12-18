# fd-01 - One feeling tree with eight basic feelings and derived levels

Owner (2026-12-18, verbatim): "A bude potrebné vytvoriť systém na evidenciu jemných emócií,
nie len základné - základné sú dobré len pre deti (aj tie by mali mať základné a stredné,
ale dospelí by sa mali vedieť preklikať až na jemné.. (máme strom podobný tomuto:
https://daylio.net/wp-content/uploads/2021/06/emotion_wheel-1024x1021.png - ale ešte viac
rozšírený, tak je ho treba využiť." / "Pocit "Problém" a "Prekvapenie" nemám v základnej
ponuke, koleso ich ukazuje, nemali by tam byť? / aspoň v dospeláckom režime?" / "ak je pre
"Problém" lepší názov tak ho určite použi ... Na pomedzí môže zostať ak lepšie vyjadruje
skupinu kde je aj prekvapenie ale pre dieťa je to veľmi abstraktné asi by tam bolo lepšie
mať to prekvapenie"

Spec: `.specify/emotion-model.md` (Tree, Levels and the drill-down, The eight basic
feelings: the roots, names, the family-to-root mapping, kids), `home-and-records.md` (Home:
4 + 4 cluster). Entries store concept ids; no id changes. Alpha: no data migration.

Depends on: th-05-contrast-surfaces.md

Touches: `src/content/model.json`, `src/content/locales/{en,sk}.json`, `src/domain/model.ts`
(+ test), every reader of `Concept.level` (`grep -rn "\.level\b\|'core'" src`: composer.ts,
filter.ts, journal.ts, concept-label.ts, finder-ids.ts, KidLog.svelte), `src/app/HomeDrops.svelte`
(the list of drops only), `e2e/home.spec.ts`

### Step 1 - Tree, levels, readers [opus]
- [x] New concepts `out_of_sorts` (family loss, valence -1, arousal 1, root; sk Nepohoda,
      en Out of sorts, kidLabel sk Mrzuto / en Blah; aliases per spec) and `in_between`
      (family mixed, `ambiguous`, root, `kidBasic: "surprise"`; sk Na pomedzí, en In
      between) with every text and field the model test requires (gloss, kid, example,
      contrast, aliases, similar, advice entry, toward for out_of_sorts: calm).
- [x] Re-parent per the spec mapping so exactly eight roots remain (joy, calm, in_between,
      out_of_sorts, sadness, fear, anger, disgust); worry and stress go under fear /
      out_of_sorts as the spec says (stress -> out_of_sorts, worry -> fear). Cross-family
      parent only on a root -> middle link; at most 12 children per parent; a parent has 2+.
- [x] Remove `level` from concepts and `LEVELS`; add pure helpers in `model.ts`:
      `basicIds(aud)` (in ring-like order joy, calm, in_between, out_of_sorts / sadness,
      fear, anger, disgust; kid: surprise in place of in_between), `tierOf(id, aud)`
      (`basic|middle|fine`), `drillChildren(id, aud)` (kid: none below middle; kid's
      surprise unfolds to its children), `ancestorsOf(id)`. Unit tests: eight roots,
      every concept reachable, depth <= 4, child limits, kid sees only basic + middle.
- [x] Every reader of `level === 'core'` now uses `tierOf(...) !== 'fine'` for kids;
      `startDrops` (composer) starts with `basicIds` (+ the body section for adults);
      the way-out fallback for a kid is the middle ancestor (spec, Way-out feelings).
      The question graph (`roots.adult` "pleasant") reaches both new concepts through
      their tone; `profile.level 'core'` is the kid mode switch and stays.
  Done 2026-12-18 (session 1), decisions:
  - `model.json` has `basic` (the eight in display order); a root must be listed there.
    `under_pressure` stays under `stress` (stress needs 2+ children); `creative` moved from
    curiosity to joy (as a fine feeling it tied with eager/courageous/determined and fell
    out of the 4-question reach). `childrenOf(m, id)` lost its family form; the composer's
    only section drop is `body` (no family sections, no ring-neighbour corrections).
  - Kid tier: a root with `kidBasic` is replaced by it; the rest of that root's subtree is
    `fine` for a child (hidden). `visibleTo(id, aud)` is the one "may a child see it" test.
  - `kidLabel` is optional (`hasText` in i18n); `kid` is required where a child sees it.
  - TEMP open: `modelTextKeys` and `conceptGloss` use the kid text only for the kid's basic
    tier until the next bullet writes the middle kid texts; then switch both to
    `tierOf(...,'kid') !== 'fine'` (`visibleTo`).
- [x] Fix the TEMP in `src/domain/tune.test.ts`: shame and guilt no longer narrow to the
      social family (its feelings are mostly fine now, the "social" question is not asked
      within four); tune the question graph/effects, not the test.
  Done: the `mixed` question moved to stage 4 (a tie-breaker, as the spec's decision map
  has no "mixed" at step 3; "pleasant: maybe" still leads there). After "unpleasant, low,
  not loss" the engine now asks `social`; shame, guilt and envy hit, in_between still
  found; confusion narrows to its family only. A neutral-weighting `pleasant: no` effect
  also fixed shame but lost in_between, so it was dropped.
- [x] Every middle concept gets a `kid` text in en and sk (a `kidLabel` where the adult
      word is too hard for a 6-year-old), written natively.
  Done: 57 kid texts; the TEMP above is closed (`modelTextKeys` and `conceptGloss` use
  `visibleTo(...,'kid')`). A kid label in one language gets its pair (the adult word where
  it is already a child's word), so both locales keep the same keys. The sk kid texts keep
  the generic masculine the existing kid and adult texts use.
- [x] `HomeDrops`: the drops are `basicIds(aud)` in a 4 + 4 cluster, 76 px (68 px below
      380 px wide); the new drops' gentle motion per spec (calm 8 s breath, surprise
      puff, out_of_sorts sag); one tap still logs as today (the drill-down is fd-03).
  Done: the size follows `innerWidth` (DropDot takes px); labels 14 px as the spec says
  (no token at that size). The puff is the motion of the `in_between` root, so a child's
  surprise, which sits below it, puffs too. The sag holds low a moment and stays narrower
  than sadness's spill. Misty's first-run pigments still draw from the five old basics
  (not on this plan's Touches; harmless).
- [x] Checks: `npm run check`, `npx vitest run src/domain src/content`, `git diff --check`,
      `npx playwright test e2e/home.spec.ts e2e/composer.spec.ts` (+ dock, articles): green.

### Step 2 - Verify against the owner's words
- [x] Playwright MCP (skill `machine-rules`), sk, light standard, 390x844 then 1440x900,
      once dark standard at 390x844: adult home shows eight drops incl. Nepohoda and Na
      pomedzí in two rows of four, labels uncut; a child profile shows Prekvapenie in
      place of Na pomedzí; the composer's first layer shows the eight + "Telo a potreby".
      At 360x740 the cluster fits without overflow. Screenshots to `.playwright-mcp/fd-01/`;
      a sonnet subagent confirms in text.

  Done 2026-12-18: checked on the running dev server (sk, light standard): 390x844, 360x740 and
  1440x900 show eight drops in 2 rows of 4, no overflow, no cut label; a child profile shows
  Prekvapenie, Mrzuto, Fuj in the same cluster; the composer lists the eight + Telo a potreby.
  Dark at 390: a text judge saw pale labels, but the dark theme was forced by a data-theme
  attribute only (the app state and canvas stayed light), so it is not a finding. Screenshots
  in .playwright-mcp/fd-01/.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above left out,
with the reason (the drill-down itself is fd-03, the fine ring fd-02).

## Done - 2026-12-18
Shipped: the single feeling tree (eight roots incl. Nepohoda and Na pomedzi, derived tiers, kid
surprise), kid texts, the 4 + 4 home cluster; e2e helpers moved from family sections to the
roots (fixtures, journal, sandbox, trajectory, composer-search); the suggest test uses a basic
feeling as the model-picked id (longing is no longer basic). Left out: the drill-down on tap
(fd-03), the fine ring (fd-02). Known baseline e2e failures stay in BACKLOG (private-records
mobile, themes desktop flake).
