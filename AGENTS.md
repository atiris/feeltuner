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
- Fictional data only. No telemetry, no external calls at runtime; the only exceptions
  are the opt-in one-time download of the on-device AI model (`.specify/ai-support.md`)
  the opt-in relay server and the opt-in own cloud storage for the encrypted backup
  (`.specify/privacy-sharing.md`).
- Testing until `17-hardening-tests.md`: only essential tests - pure engines (domain,
  crypto, data round trips) and one e2e per plan for its critical path. Skip the
  rest of a plan's test list, name what was skipped in its `## Done` for plan 17.
- Second view on critical changes (crypto, PIN and profile/guest isolation, intimate
  diary privacy, data migration and import, AI privacy and output validation): run a
  review subagent on a different model or setup than the session, weigh its findings,
  fix the confirmed ones.
- Alpha (owner, 2026-12-16): the local DB schema may change freely without a migration;
  bump the DB version and recreate the stores, old local data is dropped.
- Licenses: code MIT, texts in `src/content/` CC BY 4.0. The server repository is
  private, all rights reserved.
- No participant research; after release GitHub issues are the only feedback channel.
- Competitor facts go to `.specify/competitors.md` with dated primary sources.
- Before finishing every task or plan: the checks below, then a normal commit with
  hooks. Queue plans run one at a time, never in parallel slots.
- The public alpha is used only by the owner. After checks, commit and push changes
  directly to origin/main immediately. The push deploys to feeltuner.com via Pages.

## Checks

- After every change: `npm run check`, `npx vitest run <related tests>`, `git diff --check`.
- Before the commit: `npm test`, and `npm run e2e` (the affected specs for a small change,
  all of them when a plan finishes).
