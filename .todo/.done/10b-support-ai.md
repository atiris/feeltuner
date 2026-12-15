# 10b Support scenarios and on-device AI

Depends on: 10-what-now-help-onboarding.md
Read: `.specify/ai-support.md`, `.specify/emotion-model.md`.

## Goal
Suggest a fitting support scenario from the current state and history, with a
deterministic engine always and an optional model that runs only on the device.

### Step 1 - Scenarios and rule engine
- [x] Scenario schema in `src/domain/model.ts`; ~25 scenarios in `model.json`
      (triggers, steps, avoid_when, goal, for) with EN and SK texts (native Slovak);
      reason codes with texts in both locales.
- [x] `src/domain/support.ts`: scoring per ai-support.md, using "did it help?"
      feedback from 10; essential tests only (trigger match, avoid_when, safety bypass).
- [x] What-now shows the top scenarios as a guided card (steps one by one, optional
      breathing pacer drawn as a pulsing drop); "for someone close" and child variants.

### Step 2 - On-device model adapter [opus] (done)
- [x] Research the current on-device options (browser Prompt API status, WebLLM,
      transformers.js; model size, license, WebGPU support on mobile) and record the
      choice in `.specify/ai-support.md`.
- [x] `src/ai/`: worker, capability detection, opt-in download with size and progress,
      cache, delete; English prompt builder from ids; strict JSON parse and schema
      check; fallback to the rule engine on any failure or timeout (8 s).
- [x] Settings: "Smart suggestions on this device" liquid toggle, runtime in use,
      model size, delete model. Only the opt-in download leaves the device.
- [x] One e2e: suggestions work with the model disabled; a mocked model result
      renders localized texts.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Second view: a review subagent on a
different model than this session checks privacy (no note or free text reaches the
model, no network after download) and output validation; weigh and fix confirmed
findings. Playwright MCP at 390x844: a guided scenario in SK.

## Progress
- Step 1 done. Decisions: `reconnect` is a scenario-only goal (`SUPPORT_GOALS`), so advice goals stay unchanged; hopelessness triggers `reach_out` and grounding so a safety state still gets body/people options; "did it help?" feeds scoring via `usuallyHelps` goals; the close tab has a child toggle. Unit tests in `support.test.ts`; e2e extended in `whatnow.spec.ts`.
- Step 2 done. Decisions: runtimes are Chrome's Prompt API (Chrome 148+), then transformers.js 4.3.2 + `onnx-community/Qwen3-0.6B-ONNX` q4f16 pinned to revision `79346d37` (about 606 MB; 0.6B over 1-2B for phones, recorded in `.specify/ai-support.md`); the local runtime needs WebGPU `shader-f16`, else rules only. The ONNX runtime wasm is bundled (`?url`) instead of the jsDelivr default, so only the model download leaves the device; the worker chunk is kept out of the precache and runtime-cached in `feeltuner-ai` after first use, cleared with the model. Urgency always comes from the rules (`urgencyOf`); `eligibleScenarios` is shared with the model, whose reason codes are checked against the person's data (no false "helped"). The Prompt API is called from the page (it runs outside it anyway); the local model runs in `src/ai/worker.ts`. Qwen3's thinking block is turned off (`enable_thinking: false`) and stripped. The e2e (`e2e/ai.spec.ts`) mocks `window.LanguageModel`; no real model runs in tests. Finish done: check, test and e2e green (drop and field e2e flaked once under load, pass alone); Playwright MCP at 390x844 in SK showed the guided card and the settings section; an Opus second view found privacy clean and one validation hole (the model could claim a reason the scenario triggers do not back), fixed by deriving allowed reasons from `reasonHits` in `support.ts`, the same hits the rules score.

## Done - 2026-12-15
On-device support suggestions shipped: 25 scenarios, rule engine, guided cards, opt-in model (Prompt API or Qwen3 0.6B via transformers.js) with strict validation and rule fallback. Test depth beyond the essentials and a real-model run are left for plan 17 (no real model runs in tests).
