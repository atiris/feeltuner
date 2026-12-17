# UI 4 - Welcome: who card, restore choices, AI consent

Owner request 2026-12-17 (`.todo/.done/intake-ui-20261217.md`). Why: the who card had a
Back and Next that made no sense, the server restore looked heavy and asked for a server
address nobody knows, the AI question was vague about what happens on the device.

Depends on: ui-3-welcome-gathering.md

## Decisions
- No bottom `nav` (Back/Next/Done) in `FirstRun.svelte` at all; every card carries its own
  buttons. The who card cannot go back; the name field's confirm drop finishes it (as now
  with Enter). An empty name confirms too (owner keeps the default name).
- Restore under the who card, two quiet buttons: "Obnoviť zo servera" and new "Obnoviť zo
  súboru" (en "Restore from a file"), the latter reusing the file import of
  `DataSettings.svelte` (extract the import into a small shared component if it is
  inline; same validation, same summary). Own storage restore stays when providers exist.
- Server restore card (`RelaySettings.svelte` in `restore` mode): title "Pripojiť sa na
  server a obnoviť údaje" (en "Connect to the server and restore"); one thin border, no
  card inside a card; fields: login name, password, then a `LiquidToggle` "Vlastný server"
  (en "Own server"), off by default; when on, the address field appears prefilled
  `api.feeltuner.com`. `https://` is prepended when no scheme is typed; `http://` is
  rejected with a line under the field. Off = the default server `https://api.feeltuner.com`.
  The relay settings in Settings use the same form for login (same component).
- AI card: title "Môžem premýšľať, čo ti poradím?" (en "May I think about what to
  suggest?"). Body by runtime: local - "Stiahnem si malý AI model ({name}, {mb} MB) do
  tohto zariadenia."; browser - "Tvoj prehliadač má vstavaný malý AI model." Then "Ak mi
  to povolíš, toto zariadenie bude spracúvať pocity, ktoré si zapíšeš, a bude vedieť
  navrhnúť, čo s nimi robiť, aby si sa cítil lepšie." "Všetky pocity ale zostávajú tvoje,
  nič, čo napíšeš, neopustí toto zariadenie." Under it, small: "Toto rozhodnutie môžeš
  kedykoľvek zmeniť v Nastaveniach." Buttons "Povoliť" and "Nepremýšľať a neradiť".
  English written natively, same meaning.
- `.specify/privacy-sharing.md`: the default relay address and the https rule;
  `.specify/ai-support.md`: the consent wording's points.

### Step 1 - Cards
- [x] Who card without nav (Back only inside the restore sub-cards). Open: the "Restore from a file" button; the import in DataSettings is inline and PIN-gated, extract it into a shared component first.
- [x] Server restore form with the own-server switch and https rule (unit test for the
      address normaliser).
- [x] AI card texts and buttons (locales, e2e, specs).
- [x] Playwright MCP 390x844 (server restore switch off/on seen; file restore and who -> AI covered by e2e on mobile and desktop): who -> AI -> home; who -> restore from file
      with a fixture export; server restore card with switch off/on.

## Finish
`npm run check`, `npm test`, `npx playwright test e2e/firstrun.spec.ts e2e/relay.spec.ts`
(updated), `git diff --check`; commit, move to `.todo/.done/`.

## Done - 2026-12-17
Who card without nav, restore from a file (shared `BackupImport.svelte`, also used by DataSettings), server restore form with own-server switch and https rule, AI consent card. Also fixed: relay restore stored a `$state` proxy in IndexedDB (DataCloneError), stale e2e (journal backup v3, relay switch name, wipe reload race). Left out: 1440x900 manual pass (e2e covers desktop). Backlog: Misty/footer layering note from the owner.
