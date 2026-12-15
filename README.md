# FeelTuner

FeelTuner is an offline-first, bilingual (English and Slovak) web app that helps you notice and name how you feel. A liquid drop guides you through a few simple questions, and your entries stay on your device.

## Run

```
npm install
npm run dev        # http://127.0.0.1:5173
```

## Check

```
npm run check      # svelte-check + tsc
npm test           # Vitest
npm run build      # production build with the PWA service worker
npm run e2e        # Playwright (mobile 390x844 and desktop 1440x900), builds first
```

`FEELTUNER_BASE=/feeltuner/ npm run build` sets the base path for GitHub Pages.
`npm run icons` regenerates the placeholder icons in `public/icons/`.

## License

Code: MIT. Texts in `src/content/`: CC BY 4.0. License files are added before release.
