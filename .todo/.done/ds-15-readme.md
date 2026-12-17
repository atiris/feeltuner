# DS 15 - README rewrite with how to add scenarios, articles and questions

Owner, 2026-12-17: the README is out of date; it should say how to add another support
scenario and a "blog article" (simple markdown, marked with when to activate it or with
keywords so it can be offered at the right moment). Spec: `.specify/guidance.md`,
`.specify/ai-support.md`, `.specify/product.md`.

Depends on: ds-14-question-game.md

## Decisions
- Rewrite `README.md` to what the app is now (home with the five drops, Misty and
  `#/new`, record types incl. body page, people, partner, intimate, diary, day rating;
  journal, stats, city; what-now and scenarios; articles; conversations; profiles, kid
  and guest mode; backup, relay, own storage; on-device AI; languages). Short, no
  marketing; keep Live link, privacy, licenses, run and check.
- New sections, each with a copyable minimal example:
  - "How to add a support scenario": `src/content/scenarios/<id>.json` fields (schema
    `Scenario` in `src/domain/model.ts`), locale keys `scenario.<id>.<variant>.*` in
    every locale, fixtures, optional `article`, `npm test`, `npm run eval:scenarios`.
  - "How to add an article": `src/content/articles/<code>/<lang>.md`, front matter,
    `activation` (what each list matches), keywords, linking with
    `[[article:<code>]]`, the content test.
  - "How to add conversation questions": category files, flags.
- Screenshots in `docs/screenshots/` retaken at 390x844 with fictional data (home, the
  body page, the journal) via Playwright MCP.
- `src/content/README.md` points to the README sections instead of repeating them.

### Step 1 - README
- [x] README rewritten, examples checked against the code (copy an example into a temp
      scenario/article, `npm test` passes, then remove it).
- [x] Screenshots retaken (home, body, journal; city.png and tune.png dropped). Finding: a category needs 15 questions and a scenario fixture must reach the top 3 (needs an area), both documented.

## Finish
`npm test`, `git diff --check`; commit with hooks, push, move to `.todo/.done/`.

## Done - 2026-12-17

README rewritten to the current app, with copyable examples for scenarios, articles and question categories (each verified with a temp file and `npm test`); `src/content/README.md` points to it; screenshots home, body and journal retaken at 390 px. Nothing left out.
