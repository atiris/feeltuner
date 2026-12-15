# 13b Body map - tap where and how a feeling sits in the body

Depends on: 13-partner-intimate.md
Read: `.specify/product.md` (Core experience 14), `.specify/liquid-interaction.md`,
`.specify/emotion-model.md` (body and need states).

## Goal
Record a body sensation and its place in two taps on a figure instead of typing.

### Step 1 - Figure, data, journal and stats [opus]
- [ ] Domain (`src/domain/body.ts`, pure): regions (head, face, throat, chest, heart,
      stomach, belly, back, shoulders, arms, hands, legs, whole body) and sensations
      (tight, heavy, warm, cold, trembling, butterflies, ache, energy, numb); an
      entry carries `body: { region, sensation, intensity? }[]` (several marks
      allowed). IndexedDB schema version bump with an explicit upgrade function;
      export/import carry the field. Unit test for the upgrade and round trip.
- [ ] `src/ui/BodyMap.svelte`: an original SVG figure (front / back flip by swipe or
      button), soft liquid look; tap a region -> it fills with the current feeling's
      hue as a small spreading drop, a ring of sensation chips opens around the tap
      point within thumb reach; second tap saves the mark; tap a mark again to remove.
      Kid mode: the friendly drop character as the figure, simpler sensations
      (tight, warm, cold, butterflies, ache). Keyboard and screen reader usable
      (regions are buttons with names).
- [ ] Wired into the save sheet (optional "where in the body?" row, collapsed, one tap
      to open), quick log (after the feeling, skippable), kid log, and a standalone
      "body now" entry from the menu; the intimate diary may use it too.
- [ ] Journal shows marks as a tiny figure thumbnail; stats get "where feelings live":
      a heat figure per family over the chosen period; what-now may use a frequent
      region (e.g. chest + anxiety -> breathing step first).
- [ ] Support (`.specify/ai-support.md`): scenario triggers accept body marks
      (region + sensation) in `src/domain/support.ts` and `model.json`; add 3-4
      scenarios that use them (chest tight -> slow breathing, stomach knot ->
      grounding, shoulders heavy -> release and rest) with reason codes and EN + SK
      texts; the AI summary in `src/ai/prompt.ts` lists the marks; the reason check
      accepts a body reason only when a trigger backs it; tests for both engines.
- [ ] EN + SK texts written natively (region and sensation names, hints); help
      center gets a short section on why body signals matter.
- [ ] e2e: quick log a feeling, mark chest + tight in two taps, see it in the journal.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`. Playwright MCP at
390x844 then 1440x900: two-tap marking works one-handed (left and right hand), kid
figure, journal thumbnail, stats heat figure; screenshots judged by a Sonnet subagent.
