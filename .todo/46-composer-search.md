# 46 - Composer search: by questions and by filter

The search drop (lupa) in the composer finds a feeling when the person cannot name it:
by questions (today's Tune) or by a filter that narrows to the feelings that are possible.

Depends on: 44-composer-core.md
Touches: `src/app/Composer.svelte`, `src/app/composer.svelte.ts`, `src/app/Tune.svelte`,
`src/app/tune-math.ts`, `src/domain/tune.ts`, new `src/domain/filter.ts` (+ test),
`src/content/locales/*.json`, `.specify/product.md`.

### Step 1 - Questions and filter in one panel
- [ ] The search drop opens a bottom sheet with two tabs: **Otázky** and **Filter**.
- [ ] Otázky: Tune's question flow (yes / no / maybe / don't know) reused without its
      own page; the result marks that feeling in the composer (layers unfolded to it),
      ready for the "+" on Misty. Tune's page and route go away; its liquid pools are
      not needed (the composer shows the result).
- [ ] Filter: toggle chips from the appraisal tags in plain words (pleasant /
      unpleasant, calm / tense, about me / about someone / about the situation, past /
      now / future, alone / with others). The choice drops show only the matching
      feelings live; tapping one marks it; "+" pours it as usual.
- [ ] Check: unit test of the filter, one e2e (filter to a feeling and pour it),
      `npm run check`, Playwright MCP at 390x844.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
