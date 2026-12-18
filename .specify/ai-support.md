# Support scenarios and on-device AI

## What and why

The owner wants an assistant that looks at the current state and history and suggests
a fitting support scenario - **only on the user's device**. No server inference, no
processing of anyone's data elsewhere. The app must stay fully useful without it.

## Support scenarios (playbooks)

One language-neutral file per scenario, `src/content/scenarios/<id>.json` (the schema is
`Scenario` in `src/domain/model.ts`, checked against every file by
`src/domain/scenario-fixtures.test.ts`), texts per locale under
`scenario.<id>.<variant>.title|step.<stepId>`:

- `id`, `goal` (calm the body, understand, express / set a boundary, redirect,
  reconnect, anchor), `for` (self / someone close / child)
- `intent`: the pattern it is meant for as signals beyond the triggers (rising tension
  in a circle, a relationship need missed, energy sources with sign, environment chips
  missing, low calm, many open thoughts, a low value, low days without anchors); one
  weight table in `src/domain/support.ts`
- `variants`: shades of the advice (`short`, `gentle`, `practical`), at least one; the
  rules pick the first listed
- `sources`: the research basis, each with the day it was checked
- `fixtures`: fictional compact histories that must / must not put the scenario in the
  rule engine's top 3; the fixture test runs every one
- `triggers`: concepts, families, blends, districts, intensity range, duration
  (e.g. same district 5+ days), body states, body map marks (region + sensation,
  e.g. chest + tight), life areas (e.g. work 4+ entries this week), share flags
  (talk request)
- `steps`: ordered step ids (texts in locales), optional timer or breathing pacer
- `avoid_when`: contraindications (e.g. no "reframe" during panic, body first)
- 70 scenarios: 37 from phase one (the owner's taxonomy and general self-help
  practice) and 33 research-based ones (12 of them on communication, `.research/communication.md`), among them behavioural activation, opposite action,
  self-compassion break, reappraisal, defusion, values-based action, expressive
  writing, physiological sigh, muscle relaxation for adults and kids, if-then plans,
  nature time, sleep routine, social support, brain dump, one task with a timer and
  the long-stay and drift prevention ones (`wellbeing.md`, trajectory triggers); the
  research with dated sources is in `.research/scenarios.md`. Claims stay modest.

## Two engines, one output

Both return the same validated result: `{ scenarioIds: string[<=3], reasonCodes:
ReasonCode[], variants: Variant[], urgency: 'none'|'gentle'|'safety' }`, one reason
and one variant per id. The UI renders only localized texts for these ids, codes and
variants - **a model never writes text the user sees**, which solves languages and
keeps advice within reviewed content.

1. **Rule engine** (always on, `src/domain/support.ts`): scores scenarios by triggers,
   recent history and the recommendation log ("did it help?", see `wellbeing.md`),
   which also picks the variant. Instant, deterministic, tested.
2. **On-device model** (opt-in, `src/ai/`): reasons in English, because small models
   are best in English. Input: a compact English summary built from ids (current
   feelings with English labels and intensity, body map marks and life areas of the
   current entry, 14-day district and trend, frequent concepts, frequent areas and
   body regions) plus the eligible scenarios the person's data gives a reason for, as
   `id: one-line English summary` with their variant ids, the reason codes that are
   true for them and, from the recommendation log, only `offered N, helped M` per
   listed scenario - never a time, a reason or a district of a single event. With a
   desired state chosen (`wellbeing.md`, rule 2) also its id and what preceded the
   person's own moves into it as `kind:id (n of m)` - built-in source tags, environment
   chips, scenario ids, `anchor`, `people`; own tag names never. Output:
   JSON per the schema above; each id, reason and variant is checked against what the
   rules allow for that scenario, and anything invalid falls back to the rule engine.
   Notes and free text are never sent to the model.
   The settings name exactly this list (what is read, what never is, nothing leaves
   the device), because people hesitate with AI over what it sees.

Runtime order, chosen at start and visible in settings:
- Browser built-in on-device model (Prompt API) when the browser offers it.
- Otherwise a small instruction model run locally on WebGPU. Downloaded once on
  explicit opt-in with the size shown, cached in the browser, deletable in settings.
- No WebGPU or declined download: rule engine only.

The local model runs in a Web Worker; the Prompt API already runs outside the page.
Urgency always comes from the rules. Safety concepts (hopelessness, panic, self-harm
words in aliases) bypass the model and show the fixed safety card.

Tuning scenarios: the fixtures drive both engines. The rule engine is held to them by
the fixture test in `npm test`; the model is measured by the dev-only
`npm run eval:scenarios`, which runs every fixture through the app's own path (same
options, prompt and validation, invalid answers count as misses) on the pinned local
model on CPU and writes `.eval/scenario-report.md` and `.json`: top-1 / top-3 hit rate
per scenario and engine, false picks of must-not fixtures, what was picked instead and
the invalid outputs. `EVAL_ONLY=<ids>` and `EVAL_MAX=<n>` narrow a run. It never runs
in the app, in `npm test` or in the checkpoint, and it is offline after the one model
download into `.eval/models/` (git-ignored). A scenario the model keeps missing gets a
sharper title, intent or fixtures, not a special case in the prompt.

## Finding words by a phrase (the one free-text exception)

The composer's search takes a short phrase in the person's own words ("I need my
partner to be romantic"). Plain word matching over labels, glosses and aliases of the
active language always answers (`src/domain/phrase-match.ts`). When the model is on,
it also gets this phrase - the only free text it ever reads - with a list of at most
40 candidates as `id: English label`, and answers `{ ids: string[<=3] }`; ids outside
the list or any other shape fall back to word matching. Why this is safe: the person
types the phrase for this purpose at this moment, the model runs on the device, the
phrase stays in the search field's memory only (never stored, logged, synced or put
in an entry), and the model still writes no visible text - only ids from the list.
Notes, tags, diary text and other stored free text are still never sent.

## Runtime choice (2026-12-15)

- **Browser built-in:** Chrome's Prompt API (`LanguageModel`, Gemini Nano) shipped
  on the web in Chrome 148 (May 2026); English input and output, and a JSON-schema
  `responseConstraint` that holds the model to the result shape. The browser
  downloads and owns that model, so the app cannot report its size or delete it.
  Firefox and Safari do not offer it.
- **Local:** transformers.js 4.3 (Apache-2.0) with `onnx-community/Qwen3-0.6B-ONNX`
  in `q4f16` (Qwen3 is Apache-2.0), pinned to one revision; about 606 MB with the
  tokenizer and the ONNX runtime, which ships with the app instead of a CDN. A 0.6B
  model rather than 1-2B: the task is choosing ids from a short list, and phones need
  the smaller download and memory. Needs WebGPU with `shader-f16`; without it the
  rule engine stays alone. WebLLM was not chosen: still 0.2.x and its own model
  format, while transformers.js has a stable release and the ONNX model hub.
- Sources: Chrome 148 release notes (developer.chrome.com/release-notes/148),
  Prompt API docs (developer.chrome.com/docs/ai/prompt-api), npm
  `@huggingface/transformers` 4.3.2 (2026-11-25), Hugging Face model card
  `onnx-community/Qwen3-0.6B-ONNX`; checked 2026-12-15.

## Offered in the welcome

The step after the vocabulary (before local or account) offers the opt-in when the
device can run a model and it is not on yet: what it does, that it runs only on the
device and nothing leaves it, and one toggle row per runtime the device offers (owner,
2026-12-18): the browser's model (nothing is downloaded) and the small local model with
its name and real download size. At most one is on; the browser's is on by default when
offered, the local one off; both off means rules only. Continue applies the choice. The
consent card asks "May I think about what to suggest?" and says three things: the model
is downloaded onto (or already in) this device; with the person's permission the device
processes the feelings they log and can suggest what to do with them; all feelings stay
theirs, nothing written leaves the device. A small line right above Continue
says the choice can be changed in Settings at any time (owner, 2026-12-18: it is read
before choosing, not after).
The download goes on after the welcome closes; Misty says once, in a short bubble
above him, when it is ready, or calmly that it failed and where to retry (settings).
