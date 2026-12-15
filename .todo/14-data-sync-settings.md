# 14 Data, backend seam and settings

Depends on: 13-partner-intimate.md
Read: `.specify/privacy-sharing.md` (Backup and device transfer, Backend seam),
`.specify/liquid-interaction.md` (liquid toggle reference).

## Goal
Own data fully (export, import, move to a new phone), a clean seam for the future
paid server, and a settings screen that feels liquid.

### Step 1 - Export, import, SyncAdapter, settings
- [ ] Export: encrypted backup file (password, PBKDF2 + AES-GCM) of all profiles the
      owner unlocks; plain JSON of the active profile; intimate diary only with a
      separate confirmation. Import merges by id with a summary (added, updated,
      skipped). Device transfer = encrypted file via Web Share or download; tests for
      round trip and wrong password.
- [ ] `src/sync/adapter.ts`: `SyncAdapter` interface (pair, pushSnapshot,
      pullSnapshots, notify, callForHelp, status); `LocalAdapter` wraps 13's QR/file
      flows; the app uses only the interface.
- [ ] `docs/server-api.md`: HTTP contract for `atiris/feeltuner-server` (auth by
      device key, E2E-encrypted blobs only, endpoints for snapshots, pairing relay, push
      subscriptions, help calls, subscription status); paid scope = storage, sync,
      notifications; nothing server-specific in the client beyond this contract.
- [ ] Liquid toggle component (gooey knob that stretches when switched, original
      code in the spirit of the reference) used for all boolean settings.
- [ ] Settings view: language, mode, handedness, performance tier, motion, sound,
      default share level, profiles, guest, PIN, data, first run again, help, about
      (version, license, GitHub issues link).

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844: export, wipe,
import restores everything; toggles feel right; screenshots judged by a Sonnet
subagent.
