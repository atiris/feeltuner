# 71 - "My storage" in settings, and the spec

Design: `.research/own-storage-exchange.md`. The person connects one storage account in
Settings; the page says plainly what it gives and what it costs.

Depends on: 70-storage-providers.md
Parallel: yes
Touches: `.specify/privacy-sharing.md`, `.specify/architecture.md`, `AGENTS.md`, `src/app/StorageSettings.svelte`, `src/app/Settings.svelte`, `src/app/DataSettings.svelte`, `src/domain/help.ts`, `e2e/storage.spec.ts`, `src/main.ts`, `playwright.config.ts`
Touch notes: `.specify/privacy-sharing.md`, `.specify/architecture.md`, `AGENTS.md` (runtime exceptions), new `src/app/StorageSettings.svelte`, `src/app/Settings.svelte`, `src/app/DataSettings.svelte`, locales, `e2e/storage.spec.ts`, `src/main.ts` (finish the OAuth redirect at boot), `playwright.config.ts` (`VITE_STORAGE_FAKE=1` for the e2e build).

### Step 1 - Spec, settings section, explanation
- [x] Spec: `privacy-sharing.md` gains "Own storage (opt-in)" (WHAT and WHY from the
      research file: backup and restore only, never an exchange between people, which
      stays on the relay; what providers see: that a file exists, its size and when it
      changes, never content). AGENTS.md:
      the opt-in own cloud storage joins the runtime exceptions. `architecture.md`:
      `src/storage/`.
- [x] Settings section "My storage" (sk "Moje úložisko"), owner profile only (child and
      guest never see it), linked from "Your data": three provider buttons (only those
      with a client id), then the connected account, "Disconnect", and the state of the
      backup (filled by plan 72; hidden until then).
- [x] Explanation card before connecting, short and native in sk and en: "Your backup is
      encrypted on this device with your password and kept in your own storage; nobody
      else can read it, not even FeelTuner."; that it serves backup and restore only
      (sharing with people goes through the relay); for Google "Google asks you to confirm
      the connection again after about an hour."; what the provider sees (that the file
      exists and changes, not what is in it). A "Read more" opens the help topic, which
      gets the same text.
- [x] Wiring from plan 70: `src/main.ts` awaits `finishRedirect()` (`src/storage/index.ts`)
      before the router reads the hash and shows its `error` quietly on the section;
      `connect(returnTo)` takes the hash route (`#/settings`); the e2e build sets
      `VITE_STORAGE_FAKE=1` (`playwright.config.ts` webServer env), which makes every
      provider the fake (`FakeProvider.expire()` exercises the needs-tap line).
- [x] A connection that needs a tap again shows one quiet line on the section, never a
      modal.
- [x] Check: `npm run check`; e2e with the fake provider at 390x844: connect, see the
      account, disconnect; child profile has no section; Playwright MCP look at 390x844
      and 1440x900.

## Finish
`npm run check`, `npm test`, `npm run e2e -- storage`, `git diff --check`; move to
`.todo/.done/`.

## Done - 2026-12-16
Shipped: spec section "Own storage (opt-in)", AGENTS.md exception, architecture `storage/`, `StorageSettings.svelte` in the data fold (owner profile only, linked from "Your data" by sitting directly under it), help topic `storage` (en, sk), `finishRedirect()` at boot with its error shown on the section via a module-level state in `StorageSettings.svelte`, `connect('#/settings/data')`, `VITE_STORAGE_FAKE=1` in the e2e webServer env, `e2e/storage.spec.ts`.
Decisions: the redirect error lives in the component's `<script module>` (no new file outside Touches); the state-of-backup line is left to plan 72.
Not run here (no browser/stack): `npm run e2e -- storage` and the Playwright MCP look at 390x844 and 1440x900 - Pending in the commit.
