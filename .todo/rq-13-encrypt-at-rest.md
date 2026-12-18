# rq-13 - Records unreadable at rest without a PIN too

Owner IDs (ledger `.todo/intake-requests-20261218.md`): C27 C28.
Owner (2026-12-18): "Bez PIN-u na profile sú záznamy o partnerovi a intímne záznamy v zariadení
uložené nešifrované. - toto netreba. A ak je to možné chcem aby záznamy boli uložené nečitateľne
aj bez pinu a aplikácia ich pri otvorení dešifrovala - ak by to nebol performance problém."

Spec: `privacy-sharing.md` - record WHAT and the honest limit: without a PIN the key lives on
the device, so this stops reading the raw storage (devtools, disk copies, other tools), not
someone who opens the app. Critical (crypto, data): second-view review subagent required.

### Step 1 - Measure, then decide [opus]
- [ ] Read how records and PIN encryption work today (`src/data/`, crypto helpers).
      Prototype: AES-GCM 256 via WebCrypto with a per-profile device key, generated once,
      stored as a non-extractable `CryptoKey` in IndexedDB; a PIN, when set, wraps the same
      record key (no double encryption, no re-encrypt of data on PIN change).
- [ ] Measure with 2000 fictional records: open time (decrypt all) and save time, desktop
      and a 4x CPU-throttled Playwright run. Decision rule: whole-store encryption if the
      added open time is <= 150 ms throttled; otherwise encrypt record bodies lazily per
      journal page. Write the numbers into Progress.

### Step 2 - Implement
- [ ] All record stores encrypted per record (id and timestamp stay clear for indexes);
      alpha: bump the DB version, old data is dropped. Backup export/import unchanged in
      format (it already seals the backup) - round-trip test.
- [ ] Remove the "Bez PIN-u ... nešifrované" hint and its keys (C27).
- [ ] Unit tests: encrypt/decrypt round trip, PIN wrap/unwrap, wrong PIN fails. Review
      subagent on the diff; fix confirmed findings.
- [ ] Checks: `npm run check`, crypto/data vitest, `git diff --check`.

## Finish
Playwright MCP: IndexedDB content via `browser_evaluate` shows no readable text of a saved
record; app shows it; PIN lock still works. `npm test`, `npm run e2e`, commit.
`## Done` lists C27 C28 with the measured numbers.
