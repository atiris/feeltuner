# 14 Data, backend seam and settings

Depends on: 13-partner-intimate.md
Read: `.specify/privacy-sharing.md` (Backup and device transfer, Backend seam),
`.specify/liquid-interaction.md` (liquid toggle reference).

## Goal
Own data fully (export, import, move to a new phone), a clean seam for the future
paid server, and a settings screen that feels liquid.

### Step 1 - Export, import, SyncAdapter, settings
- [ ] Export UI (data layer done in `src/data/backup.ts`, see Progress): encrypted backup file (password, PBKDF2 + AES-GCM) of all profiles the
      owner unlocks; plain JSON of the active profile; intimate diary only with a
      separate confirmation. Import merges by id with a summary (added, updated,
      skipped). Device transfer = encrypted file via Web Share or download; tests for
      round trip and wrong password.
- [x] `src/sync/adapter.ts`: `SyncAdapter` interface (pair, pushSnapshot,
      pullSnapshots, notify, callForHelp, status); `LocalAdapter` wraps 13's QR/file
      flows; the app uses only the interface.
- [ ] `docs/server-api.md`: HTTP contract for `atiris/feeltuner-server` (auth by
      device key, E2E-encrypted blobs only, endpoints for snapshots, pairing relay, push
      subscriptions, help calls, subscription status); paid scope = storage, sync,
      notifications; nothing server-specific in the client beyond this contract.
- [x] Liquid toggle component (gooey knob that stretches when switched, original
      code in the spirit of the reference) used for all boolean settings.
- [ ] Settings view (Look, Sound, AI, Sharing, Profiles, Help, About done; Data section open): language, mode, handedness, performance tier, motion, sound,
      default share level, profiles, guest, PIN, data, first run again, help, about
      (version, license, GitHub issues link).

## Finish
`npm run check`, `npm test`, `npm run e2e`. Playwright MCP at 390x844: export, wipe,
import restores everything; toggles feel right; screenshots judged by a Sonnet
subagent.

## Progress
- Done: `src/data/backup.ts` (+ test): collect, encrypt (PBKDF2 210k + AES-GCM), plain export, read with
  wrong-password vs invalid, merge by id with summary; `exportIntimate`/`importIntimate`;
  `src/sync/adapter.ts` + `local-adapter.ts` (People uses only the interface); `Settings.svelte`
  with `LookSettings.svelte` (language, simple mode, hand, tier, calm motion = tier `static`), About.
- Decisions: pairing keys are not extractable, so backups carry no peers (pair again on the new
  phone); the diary travels sealed and is imported only on a device without one, adopting the
  owner PIN of the backup; plain JSON never holds the diary; encrypted export covers all profiles
  from the owner, only the own profile from others; merge: backup wins on a difference, a local
  delete stays, local profiles are kept.
- Open: `DataSettings.svelte` (export encrypted/plain with owner PIN gate, diary toggle with its
  own confirmation, Web Share or download, import with password and summary; guest and kid
  sessions get none; after import call `initProfiles()`), its i18n keys (en + sk), `docs/server-api.md`,
  e2e `e2e/data.spec.ts` (export, delete the IndexedDB, import restores), Playwright MCP pass.

## Done - 2026-12-16
Shipped: `DataSettings.svelte` (encrypted export of all profiles for the owner, own profile for
others, plain JSON of the active profile, diary toggle with its own confirmation, owner PIN gate
when a PIN exists, Web Share with download fallback, import with password and summary, owner only,
hidden for guest and kid sessions), en + sk keys, `docs/server-api.md`, `e2e/data.spec.ts`
(export, wipe entries, wrong password refused, import restores). Checked at 390x844 with the
Playwright MCP (renders, no console errors).
Left out: screenshot judging by a subagent; the liquid feel of the toggles was not re-judged here;
a dedicated unit test for the diary-in-export path beyond `backup.test.ts`. `drop` and `field`
mobile e2e are flaky under a full parallel run (pass alone).
