# 68 - Scenario evaluation against the local model

Spec: `.specify/wellbeing.md` (Evaluation). The rule-engine side exists since plan 64
(`scenario-fixtures.test.ts`). This plan adds the dev-only model run; nothing of it runs
in the app or in `npm test`.

Depends on: 64-scenario-files.md
Parallel: yes
Touches: `scripts/eval-scenarios.test.ts`, `vitest.eval.config.ts`, `package.json`, `src/ai/prompt.ts`, `.gitignore`, `.specify/ai-support.md`
Touch notes: new `scripts/eval-scenarios.test.ts`, new `vitest.eval.config.ts`, `package.json` (script `eval:scenarios`, devDependency only if transformers.js is not already one), `src/ai/prompt.ts` (export the pure builder if needed), `.gitignore` (`.eval/`), `.specify/ai-support.md` (one paragraph).

### Step 1 - The eval runner and its report [opus]
- [x] `npm run eval:scenarios` = `vitest run --config vitest.eval.config.ts`, which
      includes only `scripts/eval-scenarios.test.ts`. It loads every scenario's fixtures,
      builds the same `SupportInput` and the same prompt as the app (`src/ai/prompt.ts`,
      no copy), runs the pinned local model (`onnx-community/Qwen3-0.6B-ONNX`, same
      revision as `src/ai/local-model.ts`) in Node through `@huggingface/transformers`
      on CPU; if `q4f16` does not run on CPU use `q4` and say so in the report header.
      Model cache in `.eval/models/` (git-ignored).
- [x] Per fixture: the rule result, the model result (validated like the app; invalid
      counts as a miss), whether the intended scenario is in the top 3 and first.
      Report `.eval/scenario-report.md` + `.json`: per scenario hit rate top 1 / top 3
      for rules and model, the confusion list (intended -> picked instead), invalid
      outputs, run time. Fixtures run with a fixed seed and temperature 0.
- [x] `--only <id>` and `--max <n>` via env vars (`EVAL_ONLY`, `EVAL_MAX`) for quick
      runs; a full run is never part of `npm test`, check or the checkpoint.
- [x] `ai-support.md`: how scenarios are tuned (fixtures -> rules in tests, the model by
      this script), that it is dev-only and offline after the model download.
- [x] Run it once fully; put the summary numbers (top-1/top-3 per engine) and the 5
      worst scenarios into this plan's `## Done`, and any scenario below 50% top-3 for
      the model into `BACKLOG.md` as one P3 line.

## Finish
`npm run check`, `npm test`, `git diff --check`; move to `.todo/.done/`.

## Done - 2026-12-16

Shipped `npm run eval:scenarios` (`vitest.eval.config.ts` + `scripts/eval-scenarios.test.ts`):
every fixture runs through `suggestSupport` itself (same options, prompt and validation,
no copy), the model is the pinned Qwen3 0.6B on CPU via onnxruntime-node, greedy
decoding (temperature 0, so no seed). `q4f16` runs on CPU; no q4 fallback was needed
(the fallback stays in the script and is named in the report header when used).
Report in `.eval/scenario-report.md` + `.json`; `EVAL_ONLY` / `EVAL_MAX` narrow a run.

Decisions:
- Hit rates count `must` fixtures (intended = the file's scenario); `mustNot` fixtures
  count as false picks when the scenario still shows in the top 3.
- When the app does not ask the model (safety, or no option backed by the data) the
  model column scores the rules answer the app shows, counted apart as "not asked";
  an asked but invalid answer is a miss.
- The `<think>` strip regex is repeated from `src/ai/worker.ts` (that file imports
  `?url` assets and cannot load in Node; it is outside Touches).
- `scripts/` is not in `tsconfig.json` (outside Touches): the script was typechecked
  once with `tsc --ignoreConfig` and the same strict flags.

First full run (160 fixtures, 80 must, 2.6 s per fixture, 409 s):
- rules: top 1 71%, top 3 100%, 0/80 false picks
- model: top 1 21%, top 3 21%, 0/80 false picks; 42 valid, 96 invalid, 22 not asked
- invalid causes: one reason/variant for several ids 63, more than 3 ids 14, an id,
  reason or variant not allowed 19 - the model mostly copies the one-entry example
- 5 worst for the model (0% top 3 on 2 must fixtures each; 13 tie):
  behavioural_activation, brain_dump, focus_timer, implementation_intention,
  nature_time; 42 of 58 scenarios are below 50% top 3 - one P3 line in BACKLOG.md
  (the cause is the answer format, not the scenarios).

Skipped: `npm test` and `npm run e2e` run in the checkpoint (`npm run check`,
`git diff --check` and the src/ai + fixture tests pass).
