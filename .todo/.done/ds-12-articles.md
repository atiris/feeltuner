# DS 12 - Articles: content files, library, links by code, Misty's offer

Owner, 2026-12-17: a "blog" part; Misty can point to it; a short advice may recommend
studying something, referenced by a code that the article also has, and turned into a
link automatically; articles are separate files per language, easy to add on GitHub.
Spec: `.specify/guidance.md` (Articles), `.specify/ai-support.md`, `.specify/wellbeing.md`
(Recommendation log).

Depends on: ds-11-people-circle.md

## Decisions
- Files `src/content/articles/<code>/<lang>.md`, front matter (YAML subset parsed by a
  small own parser, no new dependency unless one is already present): `code`, `title`,
  `summary`, `tags`, `activation` { concepts, families, districts, areas, kinds,
  scenarios, keywords }. Loaded like locales: only the active language fetched, English
  fills a missing one, `import.meta.glob` for the index (codes, titles, activation of
  all languages bundled small; bodies lazy).
- Content test (`src/content/articles.test.ts`): every file parses, `code` = folder,
  activation equal across languages, every id in activation exists in `model.json` or
  the scenario files, markdown renders through `Markdown.svelte`, every
  `[[article:<code>]]` anywhere in `src/content` resolves.
- Link syntax `[[article:<code>]]` (optional `[[article:<code>|text]]`) in locale texts,
  scenario step texts and articles; `Markdown.svelte` renders it as a link to
  `#/articles/<code>` with the article's title. A scenario file may also carry
  `article: <code>`; `SupportCards.svelte` then shows "Prečítať: <title>".
- Library route `#/articles` (search pill, tag chips, list) and `#/articles/<code>`
  (reading page, page frame, title in the header); menu item under "help me".
- Offer: a pure `matchArticles(input)` in `src/domain/` scored from activation against
  the current entry and the last 7 days (same inputs as `support.ts`); the top match
  above a threshold, not offered in the last 14 days and not dismissed twice, is offered
  by Misty once after logging or in what-now ("Chceš si o tom prečítať?" / "Want to read
  about it?"). Offers go into the recommendation log as `article:<code>` (offered,
  opened, dismissed). The model, when on, may only choose among the matched codes.
- First article: frustration with kids (`kids-frustration`), en + sk native, modest
  claims, 2-3 dated sources in `.research/articles.md`. Communication articles come in
  `ds-13`.
- Unit test for `matchArticles`; e2e: log frustration with area kids -> offer -> article
  opens; library lists it.

### Step 1 - Pipeline, library, links, offer, first article
- [x] Loader, parser, content test, link rendering, scenario `article` field. Decisions: bodies are lazy per file, the active language's articles load together (`loadArticles`, `app/articles.svelte.ts`); `[[article:..]]` is rendered by `Markdown.svelte` (help pages, articles); plain locale texts and scenario steps are not markdown, so scenarios link through the `article` field only; `kids-frustration` en + sk already written, its sources note `.research/articles.md` is still open (next bullet).
- [x] Library and reading routes (`#/articles`, `ArticlesPage.svelte`), menu item under "help me", search + tag chips; checked in the browser at 390 wide.
- [x] Offer: `matchArticles` (`domain/articles.ts`, threshold 5 so anger alone never offers a kids article), offered once as a last step of `AfterLog` (`ArticleOffer.svelte`, not for kids); what-now offer left out. Log events are `article:<code>` (`taken` = opened, `dismissed`), excluded from `helpedCounts`. Sources in `.research/articles.md`.
- [x] Playwright MCP 390x844 and 1440x900 (Slovak): offer shows, opens the article.

## Finish
`npm run check`, `npm test`, `npm run e2e`, `git diff --check`; commit with hooks,
push, move to `.todo/.done/`.

## Done - 2026-12-17

Article pipeline, library, link syntax, scenario `article` field, offer after logging (`matchArticles`, recommendation log), first article `kids-frustration` en + sk with sources. Left out: the offer in what-now and the model choosing among matched codes (no backlog need yet; communication articles come in ds-13).
