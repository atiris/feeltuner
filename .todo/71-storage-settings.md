# 71 - "My storage" in settings, and the spec

Design: `.research/own-storage-exchange.md`. The person connects one storage account in
Settings; the page says plainly what it gives and what it costs.

Depends on: 70-storage-providers.md
Touches: `.specify/privacy-sharing.md`, `.specify/architecture.md`, `AGENTS.md` (runtime
exceptions), new `src/app/StorageSettings.svelte`, `src/app/Settings.svelte`,
`src/app/DataSettings.svelte`, locales, `e2e/storage.spec.ts`.

### Step 1 - Spec, settings section, explanation
- [ ] Spec: `privacy-sharing.md` gains "Own storage (opt-in)" (WHAT and WHY from the
      research file: private backup file, outbox shared by link, per-member outboxes,
      what providers see: accounts, timing, sizes, key ids, never content). AGENTS.md:
      the opt-in own cloud storage joins the runtime exceptions. `architecture.md`:
      `src/storage/`.
- [ ] Settings section "My storage" (sk "Moje úložisko"), owner profile only (child and
      guest never see it), linked from "Your data": three provider buttons (only those
      with a client id), then the connected account, "Disconnect", and the state of the
      backup and exchange (filled by plans 72 and 75; placeholders hidden until then).
- [ ] Explanation card before connecting, short and native in sk and en:
      benefit - "Your entries and messages stay only in your storage and in the storage of
      the people you pair with. No FeelTuner server sees anything."; cost - "No
      notifications: news from your people arrives when you open the app."; for Google
      "Google asks you to confirm the connection again after about an hour."; what the
      provider sees (that files exist and change, not what is in them). A "Read more" opens
      the help topic, which gets the same text.
- [ ] A connection that needs a tap again shows one quiet line on the section and on
      people, never a modal.
- [ ] Check: `npm run check`; e2e with the fake provider at 390x844: connect, see the
      account, disconnect; child profile has no section; Playwright MCP look at 390x844
      and 1440x900.

## Finish
`npm run check`, `npm test`, `npm run e2e -- storage`, `git diff --check`; move to
`.todo/.done/`.
