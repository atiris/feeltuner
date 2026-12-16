# 68 - Scenario evaluation against the local model

Spec: `.specify/wellbeing.md` (Evaluation). The rule-engine side exists since plan 64
(`scenario-fixtures.test.ts`). This plan adds the dev-only model run; nothing of it runs
in the app or in `npm test`.

Depends on: 64-scenario-files.md
Parallel: yes
Touches: `scripts/eval-scenarios.test.ts`, `vitest.eval.config.ts`, `package.json`, `src/ai/prompt.ts`, `.gitignore`, `.specify/ai-support.md`
Touch notes: new `scripts/eval-scenarios.test.ts`, new `vitest.eval.config.ts`, `package.json` (script `eval:scenarios`, devDependency only if transformers.js is not already one), `src/ai/prompt.ts` (export the pure builder if needed), `.gitignore` (`.eval/`), `.specify/ai-support.md` (one paragraph).

### Step 1 - The eval runner and its report [opus]
- [ ] `npm run eval:scenarios` = `vitest run --config vitest.eval.config.ts`, which
      includes only `scripts/eval-scenarios.test.ts`. It loads every scenario's fixtures,
      builds the same `SupportInput` and the same prompt as the app (`src/ai/prompt.ts`,
      no copy), runs the pinned local model (`onnx-community/Qwen3-0.6B-ONNX`, same
      revision as `src/ai/local-model.ts`) in Node through `@huggingface/transformers`
      on CPU; if `q4f16` does not run on CPU use `q4` and say so in the report header.
      Model cache in `.eval/models/` (git-ignored).
- [ ] Per fixture: the rule result, the model result (validated like the app; invalid
      counts as a miss), whether the intended scenario is in the top 3 and first.
      Report `.eval/scenario-report.md` + `.json`: per scenario hit rate top 1 / top 3
      for rules and model, the confusion list (intended -> picked instead), invalid
      outputs, run time. Fixtures run with a fixed seed and temperature 0.
- [ ] `--only <id>` and `--max <n>` via env vars (`EVAL_ONLY`, `EVAL_MAX`) for quick
      runs; a full run is never part of `npm test`, check or the checkpoint.
- [ ] `ai-support.md`: how scenarios are tuned (fixtures -> rules in tests, the model by
      this script), that it is dev-only and offline after the model download.
- [ ] Run it once fully; put the summary numbers (top-1/top-3 per engine) and the 5
      worst scenarios into this plan's `## Done`, and any scenario below 50% top-3 for
      the model into `BACKLOG.md` as one P3 line.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.
