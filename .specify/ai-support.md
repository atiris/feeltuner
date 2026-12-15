# Support scenarios and on-device AI

## What and why

The owner wants an assistant that looks at the current state and history and suggests
a fitting support scenario - **only on the user's device**. No server inference, no
processing of anyone's data elsewhere. The app must stay fully useful without it.

## Support scenarios (playbooks)

Language-neutral in `src/content/model.json`, texts per locale:

- `id`, `goal` (calm the body, understand, express / set a boundary, redirect,
  reconnect, anchor), `for` (self / someone close / child)
- `triggers`: concepts, families, blends, districts, intensity range, duration
  (e.g. same district 5+ days), body states, share flags (talk request)
- `steps`: ordered step ids (texts in locales), optional timer or breathing pacer
- `avoid_when`: contraindications (e.g. no "reframe" during panic, body first)
- ~25 scenarios in phase one, written from the owner's taxonomy and general
  self-help practice (cognitive reappraisal, body and breath regulation, acceptance
  and values, relational validation, behavioral activation); claims stay modest.

## Two engines, one output

Both return the same validated result: `{ scenarioIds: string[<=3], reasonCodes:
ReasonCode[], urgency: 'none'|'gentle'|'safety' }`. The UI renders only localized
texts for these ids and codes - **a model never writes text the user sees**, which
solves languages and keeps advice within reviewed content.

1. **Rule engine** (always on, `src/domain/support.ts`): scores scenarios by triggers,
   recent history and "did it help?" feedback. Instant, deterministic, tested.
2. **On-device model** (opt-in, `src/ai/`): reasons in English, because small models
   are best in English. Input: a compact English summary built from ids (current
   feelings with English labels and intensity, 14-day district and trend, frequent
   concepts, what helped before) plus the eligible scenarios as `id: one-line English
   summary`. Output: JSON per the schema above, parsed and validated; anything invalid
   falls back to the rule engine. Notes and free text are never sent to the model.

Runtime order, chosen at start and visible in settings:
- Browser built-in on-device model (Prompt API) when the browser offers it.
- Otherwise a small instruction model run locally on WebGPU (e.g. WebLLM or
  transformers.js; pick the latest stable library and a 1-2B 4-bit model at
  implementation time, record the choice and its license here). Downloaded once on
  explicit opt-in with the size shown, cached in the browser, deletable in settings.
- No WebGPU or declined download: rule engine only.

Inference runs in a Web Worker. Safety concepts (hopelessness, panic, self-harm
words in aliases) bypass the model and show the fixed safety card.
