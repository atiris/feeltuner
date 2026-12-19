Depends on: none
Touches: src/domain/profile.ts, src/app (kid-mode readers), src/content/locales, .specify, e2e

# Simple mode as switchable defaults

WHAT: the profile mode "Komplexný / Jednoduchý" (owner, 2026-12-19; was Dospelák / Dieťa,
the identity card already shows the new names) stops being one hard switch. Simple mode
only sets defaults; every part of it is its own switch in Fine-tuning (`#/me`, "Doladenie"),
and every account may turn any of them back on. WHY: the owner wants a simpler start for
anyone (not only children) without locking features away.
Affected: `src/domain/profile.ts` (`isKidMode`, `hasFeature`, `ADULT_FEATURES`,
`FEATURES`, `OPT_IN_FEATURES`), `src/app/profile-state.svelte.ts` (`chooseKids`),
`dock.kids` and its ~115 readers in `src/app` (list: `grep -rln "dock.kids\|isKidMode" src`),
locales `en`/`sk`, `.specify/` (product, emotion-model, wellbeing, privacy-sharing,
guidance: rename kid mode to simple mode), the e2e specs that switch kid mode.
Local DB: alpha, bump the version if the profile shape changes (AGENTS.md).

## Decisions

- Simple mode = these switches, set by the mode switch, each changeable afterwards in
  Fine-tuning: `faces` (feelings with faces), `simpleVocab` (the simplified adaptive
  vocabulary: core level that grows, today `level: 'core'` + `grown`), `gentle` (the gentler
  look: kid district names and wording, today `dock.kids` in City/Collection/Stats...),
  and the adult features it turns off today (`ADULT_FEATURES`: diary, sex, boundaries,
  parking, compass, desired, partner, cycle).
- Turning simple mode on writes those defaults (faces, simpleVocab, gentle on; the adult
  features off); turning complex mode on writes the opposite. After that the mode switch
  only shows which preset the switches match; a mixed state keeps the last pressed mode.
- `hasFeature` no longer forces adult features off for a simple-mode adult profile. A
  child profile (`kind: 'child'`) keeps the hard rule (no adult features, whatever the
  switches say): that is child safety, not a preference.
- Every `dock.kids` reader is moved to the switch it really means (faces, simpleVocab or
  gentle); `dock.kids` itself goes away.
- The identity hint names a "work mode"; there is no work feature yet. Ask the owner what
  it is before inventing one; until then the hint stays as the owner wrote it.

## Steps

1. Domain (Opus): the three new features, presets for both modes, `hasFeature` rule
   above, unit tests in `src/domain/profile.test.ts`.
2. Readers (Sonnet per area): replace `dock.kids`/`isKidMode` by the meant switch;
   `npm run check` after each area.
3. Fine-tuning: the new switches with en/sk names and one hint each; the Simple/Complex
   switch on the identity card applies the preset.
4. Specs: rename kid mode to simple mode in `.specify/`, record the presets.
5. e2e: one spec - simple mode on, turn faces off and partner on in Fine-tuning, both hold
   after a reload; adapt the specs that used kid mode.

## Done - 2026-12-19

- Domain: `faces`, `simpleVocab`, `gentle` as opt-in features; `modeSwitches` writes the
  presets (complex returns the adult features to a new profile's defaults, the opt-in
  ones stay off), `shownMode` shows the matching preset, else the last pressed. `level`
  became `mode`, `kidSince` became `simpleSince` (set when the simple vocabulary goes on);
  DB version 23. `hasFeature` forces adult features off only for a child profile.
- Readers: `dock.kids` and `isKidMode` are gone; word sets read `simpleVocab`, wording and
  district names `gentle`, Misty's face and day stickers `faces`; sharing, relay, people,
  private records, stats tab, data/household and question audiences read
  `isChildSession()`.
- Fine-tuning lists the three switches with en/sk names and hints; the identity card and
  the first run apply the presets. Specs record the presets (privacy-sharing.md).
- Fixed on the way: `patchActive` now writes one patch at a time (two quick switch taps
  lost the earlier one).
- e2e: profiles.spec.ts covers simple mode, faces off and partner on surviving a reload.
- Left out: the "work mode" of the identity hint, waiting for the owner.
