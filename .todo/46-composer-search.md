# 46 - Composer search: by questions and by filter

The search drop (lupa) in the composer finds a feeling when the person cannot name it:
by questions (today's Tune) or by a filter that narrows to the feelings that are possible.

Depends on: 44-composer-core.md
Touches: `src/app/Composer.svelte`, `src/app/composer.svelte.ts`, `src/app/Tune.svelte`,
`src/app/tune-math.ts`, `src/domain/tune.ts`, new `src/domain/filter.ts` (+ test),
`src/content/locales/*.json`, `.specify/product.md`.

### Step 1 - Questions and filter in one panel (done)
- [x] Search control (lupa) at `layout.search`; `SearchPanel.svelte` is a top panel (not a
      bottom sheet) so the arc stays visible while the filter narrows it. Tabs Questions /
      Filter; Tune engine reused; `domain/filter.ts` + test; `composer.found` feeds
      `layerOf(..., {found})`; e2e `composer-search.spec.ts`. Unverified: look at 390x844.

### Step 2 - Remove the Tune page
- [ ] Delete `Tune.svelte`, route `tune`, its nav/hint/home links, `tune-math.ts` (+ test),
      `e2e/tune.spec.ts` and Tune-only locale keys; fix `e2e/hint.spec.ts` and other specs
      that visit `#/tune`; update `.specify/product.md` and the help text; look at the
      search panel at 390x844 with the Playwright MCP.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
