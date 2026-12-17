# DS 11 - People circle: family and around become one record type with groups

Owner, 2026-12-17: "Okolie" and "Rodina" are very similar; unify them, pick in the first
step whether it is family, work or something else, and keep a hierarchy of people
(colleagues under work, family members under family). Spec:
`.specify/home-and-records.md` (Record types `people`, People).

Depends on: ds-10-body-page.md

## Decisions
- Record kind `people` replaces `family` and `around` (`RECORD_KINDS` and the composer
  in `src/domain/composer.ts`, `kinds/PeopleRecord.svelte`, journal rendering, stats,
  backup, relay/share snapshot types, scenario triggers that name the kinds). Alpha: DB
  version bump, stores recreated, no migration (AGENTS.md). The composer's source
  question keeps "family" and "around" as answers mapped to the group step.
- Groups: built-in `family`, `work`, `school`, `friends`, `neighbours`, plus own groups
  (name only). A person belongs to exactly one group; people and groups are local to
  the profile, never shared or sent to a model (as now). Existing people store
  (`people-list.svelte.ts`) gets a `group` field.
- The record's first step: pick the group (ChoicePanel `tap` mode from `ds-06`; the
  groups with people first), then the whole group or one person of it (or add one
  inline), then the atmosphere (the Scales from `ds-07`) and what I need from them.
- People management (in the profile's people page or Fine-tuning, wherever the list is
  edited today): a tree - groups, members under them; add, rename, move a person to
  another group, delete a group only when empty.
- Patterns: atmosphere per person and per group.
- Kid mode: groups family, school, friends only.
- Unit tests for the domain (kind list, group mapping); e2e: add colleague under work,
  record a people entry for them, the journal shows "Práca · <name>".

### Step 1 - Domain, store, composer, management
- [x] Domain + DB bump (17, new `groups` store) + composer step + management tree; tests. Decisions: person has `group` only (roles dropped, hierarchy replaces them); records carry `groupId` + optional `personId`; group step uses chips, not ChoicePanel; `risingTension` returns built-in group ids only; composer source answers `family`/`around` of mind entries stay (they map areas); e2e `people-groups.spec.ts` (mobile + desktop) and the whole suite pass; locale prefix `peoplerec.` because `people.*` is the pairing page.
- [x] Playwright MCP 390x844 then 1440x900: people tree renders, person added under Work, no overflow at either size, no console errors.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: people kind with groups, groups store (DB 17), composer group step, management tree, e2e. Nothing left out.
