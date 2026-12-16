# 17 Hardening and advanced tests

Depends on: 16-release.md
Read: `.specify/architecture.md` (Checks), `.specify/privacy-sharing.md`.

## Goal
After the features stand, add the test depth that was deliberately postponed to move
fast: regressions, edge cases and accessibility.

### Step 1 - Test depth
- [ ] Collect the tests postponed by earlier plans (search plan `## Done` notes and
      `BACKLOG.md`) and add them by risk: data migrations and import merge, crypto
      and PIN, profile isolation, guest wipe, share-level filtering, body map data,
      relay adapter (signatures, replay, expiry), intimate diary
      exclusion, question engine paths, district math, locale parity.
- [ ] Visual regression snapshots of key views at 390x844 (`static` tier for
      stability), axe accessibility checks on every view.
- [ ] e2e for offline, install, language switch with existing history.

## Finish
`npm run check`, `npm test`, `npm run e2e` green; report coverage of `src/domain`
and `src/data`.

## Done - 2026-12-16
Shipped: unit tests for the relay client (registration once, signature over method, path, time and body hash, tamper cases, error codes), PIN lockout and kid mode, entry helpers; e2e for language switch with existing history and axe (WCAG A/AA, serious+critical) on ten views. Axe found a real defect, fixed: the City help link sat inside `role=tablist`.
Already covered by earlier plans, so not duplicated: migrations, import merge, crypto, profile isolation, guest wipe, share filtering, body map, intimate diary, districts, locale parity, offline reload (`smoke.spec.ts`).
Left out: visual regression snapshots (WebGL field is nondeterministic even on `static`), install e2e (no installable-state API in headless), coverage numbers (no coverage provider installed). `drop.spec` flake already in the backlog.
