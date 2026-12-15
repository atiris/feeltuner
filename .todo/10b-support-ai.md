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

### Step 2 - On-device model adapter [opus]
- [ ] Research the current on-device options (browser Prompt API status, WebLLM,
      transformers.js; model size, license, WebGPU support on mobile) and record the
      choice in `.specify/ai-support.md`.
- [ ] `src/ai/`: worker, capability detection, opt-in download with size and progress,
      cache, delete; English prompt builder from ids; strict JSON parse and schema
      check; fallback to the rule engine on any failure or timeout (8 s).
- [ ] Settings: "Smart suggestions on this device" liquid toggle, runtime in use,
      model size, delete model. Only the opt-in download leaves the device.
- [ ] One e2e: suggestions work with the model disabled; a mocked model result
      renders localized texts.

## Finish
`npm run check`, `npm test`, `npm run e2e`. Second view: a review subagent on a
different model than this session checks privacy (no note or free text reaches the
model, no network after download) and output validation; weigh and fix confirmed
findings. Playwright MCP at 390x844: a guided scenario in SK.

## Progress
- Step 1 done. Decisions: `reconnect` is a scenario-only goal (`SUPPORT_GOALS`), so advice goals stay unchanged; hopelessness triggers `reach_out` and grounding so a safety state still gets body/people options; "did it help?" feeds scoring via `usuallyHelps` goals; the close tab has a child toggle. Unit tests in `support.test.ts`; e2e extended in `whatnow.spec.ts`.
