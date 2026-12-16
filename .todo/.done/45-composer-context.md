# 45 - Composer context: whom, where, body, note

After a feeling is poured, the owner wants to add toward whom he feels it, where he
is, a body sign and a note, in the same composer screen.

Depends on: 44-composer-core.md, 48-body-figure.md
Touches: `src/app/Composer.svelte`, `src/app/composer.svelte.ts`, `src/domain/entry.ts`,
`src/domain/area.ts`, `src/data/db.ts`, `src/data/entries.ts`, `src/data/backup.ts`,
`src/app/BodyMap.svelte`, `src/content/locales/*.json`, `.specify/emotion-model.md`,
`.specify/privacy-sharing.md`.

### Step 1 - Context drops and the place field
- [x] Once a feeling is poured, four **context drops** join the choice arc after the
      families: Vzťah, Miesto, Telo, Poznámka. Each opens its choices as drops in the
      same arc; a chosen one is marked and shown as a small chip under Misty.
- [x] Vzťah = the life areas (`AREAS`), labelled "S kým / čím"; default "Ja sám/sama"
      (`self`). Top choices: self, partner, work ("kolegovia"), family, friends, pets,
      nature (new area `nature`), then the rest behind "more".
- [x] Miesto: new optional entry field `place`: home, outside, school, work, community,
      on the way, other. Private: never shared, never sent to the AI, not in snapshots.
- [x] Telo: opens the body figure (plan 48) as an overlay; a region then a sensation.
- [x] Poznámka: a single-line field over the keyboard with an inline confirm drop.
- [x] DB: the project is in alpha; no migration. Bump the DB version and recreate the
      stores (old local data is dropped); backup import rejects an older format.
- [x] Specs: place (WHAT, WHY private), the nature area, the alpha no-migration note.
- [x] Check: extend `e2e/composer.spec.ts` (pour, area, place, body, note, confirm, then
      the entry shows them), `npm run check`, Playwright MCP at 390x844.

Decisions: context drops are `DropRef` kinds `context`/`area`/`place`; area and place
choices toggle in place (a ring marks the chosen), `more` shows every other area (the
free `other` text is not offered here). The untouched default `self` gives way to the
first other area. The composer saves everything in one entry; the old body/area
after-steps are gone from it, only the share step stays when someone is paired (else
it closes at once). DB recreated (v8, no migration, old upgrade tests dropped), backup
v2. A separate Playwright MCP look at 390x844 was not done: the e2e drives every drop
at both sizes.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: context drops (whom, where, body, note) in the composer after the first pour, area `nature`, private entry `place`, chips under Misty, DB v8 recreated without migration, backup v2. The composer now saves everything in one entry and closes (share step only when someone is paired).
Left out: a separate Playwright MCP look at 390x844 (e2e covers both sizes); the free `other` area text is not offered in the composer.
