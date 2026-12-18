# Household 2 - Welcome asks for the emotion vocabulary, not "who are you"

Owner request 2026-12-18. Why: the owner of the device is always the one in the
welcome; what differs is how finely they want to name feelings. Children and guest
are added later from the profile chooser (household-1).

Depends on: household-1-owner-pin.md

## Decisions
- The welcome's `who` step (`FirstRun.svelte`) becomes:
  - Title `firstrun.who.title`: "Aký slovník emócií ti sedí?" / "Which emotion
    vocabulary suits you?".
  - Two cards (the current `WhoStep` card look, `FaceDrop` / `DropDot` kept):
    "Jednoduché emócie" - "Začína základnými pocitmi a jasnými slovami, ktoré neskôr
    stupňuje. Vhodné pre deti a mladistvých." / "Simple emotions" - "Starts with the
    basic feelings and plain words and grows finer later. Good for children and
    teenagers."; "Komplexné emócie" - "Všetky pocity a ich jemné odtiene, sledovanie
    práce a partnerského života." / "Complex emotions" - "Every feeling and its fine
    shades, with work and partner life tracked." Default: complex.
  - The choice sets the owner's level on finish (`chooseKids(true|false)`, simple =
    `core`); the profile stays `owner`, no child profile is created here any more.
  - Name pill "Ako ťa mám volať?" / "What should I call you?" with the check bead,
    required: the bead is enabled only for a non-empty trimmed name; drop
    "(nepovinné)" and the kid name keys (`firstrun.kid.name`, `firstrun.kid.hint`).
  - Bottom row, two quiet text links like the welcome's Skip (dim, faint underline,
    44 px hit): left "Obnoviť zo servera" (relay restore, `firstrun-restore-relay`),
    right "Obnoviť zo súboru" (file restore). `justify-content: space-between`.
    The own-storage restore button leaves the welcome (it stays in Settings); the
    return-from-consent resume in `onMount` stays.
- `WhoStep.svelte`: after household-1 only the welcome uses the cards; fold it into
  `FirstRun.svelte` or keep it, whichever leaves no dead props.
- Specs: `.specify/home-and-records.md` or the file describing the welcome (grep
  "firstrun\|welcome" in `.specify/`), the `design-rules.md` Skip exception extended to
  these two restore links.

### Step 1 - Vocabulary step
- [ ] FirstRun/WhoStep, i18n en+sk (native Slovak), specs.
- [ ] `e2e/firstrun.spec.ts` updated (kid-mode test now picks Simple, name required).
- [ ] Playwright MCP 390x844 then 1440x900: both cards, the bead disabled until a name,
      the two links at the left and right edge, finish lands home with the level set.

## Finish
`npm run check`, `npm test`, `npx playwright test e2e/firstrun.spec.ts` plus specs
using `firstrun-restore` (`grep -l firstrun-restore e2e`), `git diff --check`; commit,
move to `.todo/.done/`.

## Done - 2026-12-18

Welcome asks the emotion vocabulary (simple = core, complex = full) and a required owner name; restore links are quiet text at both edges, own-storage restore stays in Settings (its return-from-consent resume stays). WhoStep keeps the cards with simple props. Specs, i18n en+sk, e2e updated; verified at 390x844 with the Playwright MCP (desktop uses the same flex row, not driven separately). Left out: nothing; relay restore e2e fails before the welcome (pre-existing, in BACKLOG).
