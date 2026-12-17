# DS 06 - Choice panel (combobox) everywhere

Owner, 2026-12-17: panels choosing from many options should be nicer (the language panel
is the closest example today). Spec: `.specify/design-rules.md` (Components: Choice
panel, and the manual section `ds-05` wrote for it; follow that section where it is
more precise than this plan).

Depends on: ds-05-design-manual.md

## Decisions
- One component `src/app/ChoicePanel.svelte` (generic over an option `{ id, label,
  hint?, preferred? }`): search pill on top (filters by label and hint, accent- and
  case-insensitive), the list below; preferred options first under a small label, then
  all options alphabetically by the active locale's collation, preferred ones repeated
  there. Keyboard: arrows move, Enter confirms, Escape closes.
- Two confirm modes: `tap` (a tap confirms and closes) and `ring` (a tap marks the row
  and shows a confirm ring bead at that row's right end; a tap on the ring confirms; a
  tap on another row moves the mark). Multi-choice uses `ring` with several marks and
  the ring on the last marked row.
- Mobile keyboard: the panel's height follows `visualViewport` (height and offsetTop),
  so the search pill and at least three rows stay visible above the keyboard; no
  content under the keyboard. Desktop: a sheet of the manual's recipe, max 520 px tall.
- Replaces `LanguagePicker.svelte` (settings and welcome) and every list choice found
  in the manual's `## Inventory` (areas "more", place, record people, scenario or
  concept lists where they are a long list). Old components are deleted, not wrapped.
- Pure helper `choice-order.ts` (preferred + collated order, search match) with a unit
  test; e2e: settings language via search + tap; one `ring` use confirms by the ring.
- Add the component to `#/design`.

### Step 1 - Component and rollout
- [x] Component, helper and test, catalogue entry.
- [x] Every inventory use replaced, old components gone. (The language picker was the only list in the inventory; "automatic" is a `pinned` option, listed first and not repeated. `LanguagePicker` is deleted; `language-choice.ts` only feeds the panel the language data.)
- [x] Playwright MCP 390x844 (keyboard: emulate a smaller visual viewport and check the
      panel shortens) and 1440x900.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17

Shipped `ChoicePanel` (tap and ring modes, search, preferred + collated order, `visualViewport` follow), `choice-order.ts` with a test, a catalogue entry with a ring demo; the language picker (settings, welcome, catalogue) now uses it and `LanguagePicker` is gone. It was the only list in the manual inventory, so no other use was replaced; later plans (body page, people circle) adopt the panel for their lists. Keyboard check at 390x844 used a resized window (the panel shortened, search and 3+ rows visible); a real on-screen keyboard was not exercised.
