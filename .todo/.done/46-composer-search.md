# 46 - Composer search: by questions and by filter

The search drop (lupa) in the composer finds a feeling when the person cannot name it:
by questions (today's Tune) or by a filter that narrows to the feelings that are possible.

Depends on: 44-composer-core.md
Touches: `src/app/Composer.svelte`, `src/app/composer.svelte.ts`, `src/app/Tune.svelte`,
`src/app/tune-math.ts`, `src/domain/tune.ts`, new `src/domain/filter.ts` (+ test),
`src/content/locales/*.json`, `.specify/product.md`.

### Step 2 - Remove the Tune page (done)
Tune page, route, `tune-math.ts`, `e2e/tune.spec.ts`, `e2e/hint.spec.ts` (its halo test was already failing on desktop and only exercised Tune; the sandbox keeps the hint view and now offers the first-time tip), dead locale keys removed; `edgeTarget` inlined in the sandbox.

### Step 1 - Questions and filter in one panel (done)
- [x] Search control (lupa) at `layout.search`; `SearchPanel.svelte` is a top panel (not a
      bottom sheet) so the arc stays visible while the filter narrows it. Tabs Questions /
      Filter; Tune engine reused; `domain/filter.ts` + test; `composer.found` feeds
      `layerOf(..., {found})`; e2e `composer-search.spec.ts`. Unverified: look at 390x844.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: search panel (questions + filter) in the composer, `domain/filter.ts` with test,
e2e `composer-search.spec.ts`, Tune page removed, specs updated. Left out: the look of the
panel at 390x844 was not driven with the Playwright MCP (-> BACKLOG); `e2e/composer.spec.ts`
timed out once in a full parallel run on desktop and passed 3/3 alone (flaky under load);
the hint halo e2e was dropped with Tune.
