# FeelTuner

FeelTuner helps you notice and name how you feel. A liquid drop guides you through a few simple questions; you tune a feeling, mix blends, log it in seconds, mark where you feel it in the body and read what to do now. It is bilingual (English and Slovak), works offline and keeps everything on your device.

**Live: https://feeltuner.com** - open it on a phone and add it to the home screen.

<p>
  <img src="docs/screenshots/home.png" width="240" alt="Home">
  <img src="docs/screenshots/body.png" width="240" alt="The body page">
  <img src="docs/screenshots/journal.png" width="240" alt="The journal">
</p>

## What it does

- **Home** with five drops and Misty, who opens a new record (`#/new`).
- **Records**: a feeling or blend tuned with the liquid drop, plus body (with a body page), people, partner, intimate, diary and a day rating. A quick log takes seconds.
- **Look back**: a journal, stats and a city that reflects your week.
- **Support**: a "what now" guide, support scenarios chosen by rules from what you recorded, and short articles Misty offers at the right moment.
- **Conversations**: a question game for families and, in partner mode, for two.
- **Profiles** for adults and children, guest mode, a PIN, an optional private partner diary.
- **Your data**: export and import, an encrypted backup, an optional relay you choose or your own cloud storage.
- **On-device AI** (opt-in, see below); the app works fully without it.
- **Languages**: English and Slovak, written natively.

## Privacy

Everything stays on your device. There is no telemetry and no account. The only network use is opt-in: the one-time download of the on-device AI model, the relay server and your own cloud storage for the encrypted backup. Notes and free text never reach the model.

## On-device AI model

When you opt in, the app uses the browser's built-in model where it exists, or downloads [Qwen3-0.6B](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX) (Apache-2.0) once and runs it locally with [transformers.js](https://github.com/huggingface/transformers.js) (Apache-2.0). The model only chooses ids from fixed lists; it never writes text you see.

## Adding content

All content is plain files in `src/content/`; code is not needed. Every text exists in English and Slovak. Texts are CC BY 4.0. Fictional data only.

### How to add a support scenario

A scenario is one JSON file, `src/content/scenarios/<id>.json`, with a lowercase `id` equal to the file name. The type is `Scenario` in `src/domain/model.ts`. Minimal example:

```json
{
  "id": "tea_break",
  "goal": "redirect",
  "for": "self",
  "intent": {},
  "triggers": { "concepts": ["frustration"], "areas": ["work"], "intensity": [2, 5] },
  "steps": ["1", "2"],
  "variants": ["short"],
  "sources": [{ "title": "Where the idea comes from", "url": "https://example.org/paper", "checked": "2026-12-17" }],
  "fixtures": {
    "must": [{ "name": "frustrated", "feelings": { "frustration": 3 }, "areas": ["work"] }],
    "mustNot": [{ "name": "joyful", "feelings": { "joy": 3 } }]
  }
}
```

- `goal`: `body`, `understand`, `express`, `redirect`, `anchor` or `reconnect`. `for`: `self`, `close` or `child`.
- `triggers` (concept, family, body state, district, area, intensity ...) say when it fits the moment; `intent` names patterns over the week (tension, missed needs, long stay in a district ...); `avoid_when` rules it out.
- `variants`: `short`, `gentle`, `practical`; the first is the rules' pick. `pacer: true` draws the breathing pacer.
- `article`: the code of an article (see below) that the card links to.
- `fixtures`: fictional histories that must and must not put the scenario in the rule engine's top 3. Add enough detail (an area, an intensity) that it beats the existing scenarios.
- Texts go to `src/content/locales/en.json` and `sk.json`, one title and one text per step and variant:

```json
"scenario.tea_break.short.title": "A tea break",
"scenario.tea_break.short.step.1": "Step away from the screen.",
"scenario.tea_break.short.step.2": "Hold something warm for five minutes."
```

Run `npm test` (schema, locales, fixtures); `npm run eval:scenarios` runs the optional model evaluation.

### How to add an article

An article is a short markdown page, `src/content/articles/<code>/<lang>.md` - one file per language, same `code` (lowercase words joined by `-`) as the folder:

```markdown
---
code: tea-break
title: The tea break
summary: A short pause with a warm drink can take the edge off a frustrating hour.
tags: [calm]
activation:
  concepts: [frustration]
  scenarios: [tea_break]
  keywords: [tea, break]
---
# The tea break

Step away for five minutes. Hold something warm and notice it.

See also [[article:when-talk-gets-tense|when a talk gets tense]].
```

- The body uses the help subset: a `# ` title first, `##`/`###` headings, paragraphs, `- ` and `1. ` lists, `**bold**`, `*italic*`, links to `#/...` or `https://...`. No HTML, code or tables.
- `activation` says when Misty may offer the article, each list matching one thing: `concepts` (feelings of the record), `families`, `districts`, `areas` (life areas), `kinds` (record types), `scenarios` (a suggested scenario) and `keywords` (words in the note, any language, lowercase). Concepts and areas weigh most; an article is offered when the matches reach a threshold, at most once in two weeks and never after two dismissals.
- `tags` and `activation` must be equal in every language; only title, summary and body are translated.
- `[[article:<code>]]` or `[[article:<code>|text]]` links to another article; a scenario links to one with its `article` field.

`npm test` (`src/content/articles.test.ts`) checks the files, ids and links.

### How to add conversation questions

A category is `src/content/questions/<category>/<lang>.md`: a front matter and one question per line.

```markdown
---
category: tea-time
title: Tea time
audience: all
partner: false
intimate: false
default: true
---
What is your favourite warm drink?
Where would you drink it, if you could choose anywhere?
... (at least 15 in all)
```

- `audience`: `all`, `adult` or `kid`. `partner: true` keeps it to the partner mode (not listed in Fine-tuning); `intimate: true` shows it only with "record sex" on; `default` is the Fine-tuning switch until the person chooses.
- A category needs at least 15 distinct questions per language (the example shows two). Flags must be equal in every language. `npm test` runs `src/content/questions.test.ts`.

More in [src/content/README.md](src/content/README.md).

## Languages

To add one, copy `src/content/locales/en.json` to `<code>.json`, translate the values (write natively, not word by word), register it in `src/app/i18n.svelte.ts` and run `npm test`, which checks that every key is present. Or open a translation issue.

## Run and check

```
npm install
npm run dev        # http://127.0.0.1:5173
npm run check      # svelte-check + tsc
npm test           # Vitest
npm run build      # production build with the PWA service worker
npm run e2e        # Playwright (mobile 390x844 and desktop 1440x900), builds first
```

Every push to `main` is checked, built and deployed to GitHub Pages by `.github/workflows/pages.yml`. `FEELTUNER_BASE=/path/ npm run build` sets another base path.

## Feedback

Use [GitHub issues](https://github.com/atiris/feeltuner/issues): bug, idea or translation templates are ready.

## Server

The optional relay server is a separate private repository. The client talks to it only through the contract in [docs/server-api.md](docs/server-api.md).

## License

Code: MIT ([LICENSE](LICENSE)). Texts in `src/content/`: CC BY 4.0 ([src/content/LICENSE](src/content/LICENSE)).
