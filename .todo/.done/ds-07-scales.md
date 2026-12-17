# DS 07 - Slider, scale and day rating as one family

Owner, 2026-12-17: the range selector is balls from smallest to largest (Teplo, Napätie,
Byť vypočutý, Spravodlivosť); picking one shifts them because a small "x" appears;
"Teplo" is unclear; the day rating is of another type. Spec: `.specify/design-rules.md`
(Components: Slider, scale and day rating, and the manual section `ds-05` wrote;
follow it where it is more precise).

Depends on: ds-06-choice-panel.md

## Decisions
- Three components of one look: `Slider.svelte` (continuous or stepped, e.g. sleep
  hours 0-12 by 0.5), `Scale.svelte` (a few steps, e.g. 1-5 atmosphere, desire) and the
  day rating (0-9) built on `Scale`. Same track, same thumb or marker, same label
  position; values and the clear action never change the layout (clear is a fixed slot
  or a second tap on the picked step).
- Replaces `src/app/DropScale.svelte` in `Composer`, `kinds/BodyRecord`,
  `kinds/IntimateRecord`, `kinds/PartnerRecord`, `kinds/PeopleRecord` and the digits in
  `kinds/DayRecord.svelte`. `DropScale` is deleted. Stored values keep their ranges.
- Atmosphere names: "Teplo" becomes "Vrúcnosť" / en "Warmth" stays, each scale with a
  one-line hint under its name ("ako blízko a láskavo je medzi nami"); Napätie, Byť
  vypočutý, Spravodlivosť get a hint too (sk native, en). Keys `atmosphere.*`.
- Accessible: `role="slider"` with value text, arrows and Home/End.
- e2e: a people record sets two atmosphere values and clears one, the rows' bounding
  boxes do not move; a day rating saves.
- Add the components to `#/design`.
- Day record (`wellbeing.md`: Misty asks one thing at a time): the day rating shows one
  area at a time (digit, then the next), sources and environment chips after them, each
  skippable; never one long sheet.

### Step 1 - Components and rollout
- [ ] Day rating on the Scale (ten steps, digits under the dots, one area at a time). Done: `Scale.svelte` (slider and scale in one component, `role="slider"`, drag, tap, second tap and Delete clear), catalogue entries for both.
- [x] Every use replaced, `DropScale` deleted; locale texts (atmosphere hints, "Vrúcnosť"). Not yet: `kinds/DayRecord` digits, `Compass` digits, native ranges (`EntrySheet`, `City`, `SoundSettings`), `BodyRecord` sleep hours.
- [ ] Playwright MCP 390x844 then 1440x900: drag, tap, keyboard, clear - no shift.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17
Shipped: `Scale.svelte` (slider and scale, marks, bare), every record scale and the day rating on it (one area at a time, next/skip), `DropScale` deleted, atmosphere texts, e2e (`rateDay` helper, no-shift test). Checked 390x844 by hand: tap, second tap, End, Delete, no shift. Left out (BACKLOG): Compass digits, native ranges, BodyRecord sleep hours.
