# FeelTuner

FeelTuner helps you notice and name how you feel. A liquid drop guides you through a few simple questions; you tune a feeling, mix blends, log it in seconds, mark where you feel it in the body and read what to do now. It is bilingual (English and Slovak), works offline and keeps everything on your device.

**Live: https://feeltuner.com** - open it on a phone and add it to the home screen.

<p>
  <img src="docs/screenshots/home.png" width="240" alt="Home">
  <img src="docs/screenshots/tune.png" width="240" alt="Tuning a feeling">
  <img src="docs/screenshots/city.png" width="240" alt="The city view">
</p>

## Features

- Tune a feeling with the liquid drop, including blends of several feelings
- Quick log and a journal; a body figure for sensations; a "what now" guide
- Profiles for adults and children, guest mode, an optional private partner diary
- Stats and a city that reflects your week
- Export and import your data; optional encrypted sync through a relay you choose
- Optional on-device AI support (see below); the app works fully without it

## Privacy

Everything stays on your device. There is no telemetry and no account. The only network use is opt-in: the one-time download of the on-device AI model, and the relay server if you turn on sharing or sync. Notes and free text never reach the model.

## On-device AI model

When you opt in, the app uses the browser's built-in model where it exists, or downloads [Qwen3-0.6B](https://huggingface.co/onnx-community/Qwen3-0.6B-ONNX) (Apache-2.0) once and runs it locally with [transformers.js](https://github.com/huggingface/transformers.js) (Apache-2.0). The model only chooses ids from fixed lists; it never writes text you see.

## Languages

English and Slovak. To add one, copy `src/content/locales/en.json` to `<code>.json`, translate the values (write natively, not word by word), register it in `src/app/i18n.svelte.ts` and run `npm test`, which checks that every key is present. Or open a translation issue.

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
