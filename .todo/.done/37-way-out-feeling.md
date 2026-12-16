# 37 - A way-out feeling in "How do you feel?"

Owner's request (2026-12-16): the "How do you feel?" choices must always offer one
positive feeling that lies on the way out of the previous negative state. After
"worry" the row offers e.g. "relief" or "calm", not only more negative feelings, so
the quick log also invites noticing the first step toward feeling better.

Touches: `src/content/model.json`, `src/domain/model.ts`, `src/domain/journal.ts`,
`src/domain/journal.test.ts`, `src/app/HomeDrops.svelte`, `src/app/BodyNow.svelte`,
`.specify/emotion-model.md`. No DB change.

Decisions:
- Each negative concept (valence < 0) gets `toward`: one positive concept id that is a
  realistic next step out of it, not its opposite in a jump (worry -> relief, fear ->
  felt_safe, panic -> calm, anger -> calm, frustration -> relief, sadness -> hope,
  grief -> acceptance, loneliness -> felt_heard, shame -> felt_accepted, guilt ->
  acceptance, helplessness -> confidence, ...). The implementer picks the rest with
  the same rule and records the full table in `.specify/emotion-model.md`.
- Only existing concepts; texts in both languages already exist for them.
- Audience: a child profile sees only `core` concepts, whose only positive ones are
  `joy` and `calm`: when `toward` is not allowed for the audience, use `calm`.
- "Previous negative state": the main feeling of the profile's latest entry. When it
  is negative, `suggestConcepts` puts its `toward` into the list (moves it in when it
  is already there, else replaces the last slot), never twice. When the latest entry
  is not negative, the list stays as it is (it already holds positive core concepts).
- Both places that show the row (home drops, body-now) use `suggestConcepts`, so the
  rule lives there only.

### Step 1 - Way-out feeling [sonnet]
- [x] `toward` in `model.json` for every negative concept and in the `Concept` type
      (validated where the model is loaded); the table in `.specify/emotion-model.md`.
- [x] `suggestConcepts`: the way-out rule above; unit tests in `journal.test.ts`
      (negative latest -> its `toward` present once; child audience -> `calm`;
      positive latest -> unchanged; empty journal -> unchanged).
- [x] Check home at 390x844 and 1440x900 with the Playwright MCP: log "worry", the
      row then offers "relief" (sk "úľava") among the choices.

## Finish
`npm run check`, `npm test`, `npm run e2e -- e2e/home.spec.ts`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: `toward` on all 32 negative concepts (validated in `modelErrors`, table in
`.specify/emotion-model.md`); `suggestConcepts` puts the way-out feeling of the latest
entry's strongest feeling into the last slot (calm for kids); unit tests; `e2e/way-out.spec.ts`
(worry -> relief on home, mobile and desktop projects) instead of a manual MCP drive.
Left out: nothing.
