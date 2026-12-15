# FeelTuner

Public client `atiris/feeltuner`. The private server `atiris/feeltuner-server` is a
sibling repository; server material and private notes never enter this history.
The owner's private brief lives outside git (`temp/`, later `../brief/`); its binding
form is `.specify/` - read `.specify/index.md` and the files your plan names.

- Work in English (code, docs, plans, progress). Questions to the owner and the final
  report in Slovak, informal.
- English and Slovak interfaces are complete from phase one, one shared concept model;
  Slovak is written natively, not translated word by word.
- Mobile first: every UI change is checked at 390x844 first, then desktop 1440x900.
- The visual bar is `.specify/liquid-interaction.md`; a change that makes the liquid
  feel worse is a regression.
- Fictional data only. No telemetry, no external calls at runtime.
- No participant research; after release GitHub issues are the only feedback channel.
- Competitor facts go to `.specify/competitors.md` with dated primary sources.
- Before finishing: `npm run check`, `npm test`, `git diff --check`.
