# 45 - Composer context: whom, where, body, note

After a feeling is poured, the owner wants to add toward whom he feels it, where he
is, a body sign and a note, in the same composer screen.

Depends on: 44-composer-core.md, 48-body-figure.md
Touches: `src/app/Composer.svelte`, `src/app/composer.svelte.ts`, `src/domain/entry.ts`,
`src/domain/area.ts`, `src/data/db.ts`, `src/data/entries.ts`, `src/data/backup.ts`,
`src/app/BodyMap.svelte`, `src/content/locales/*.json`, `.specify/emotion-model.md`,
`.specify/privacy-sharing.md`.

### Step 1 - Context drops and the place field
- [ ] Once a feeling is poured, four **context drops** join the choice arc after the
      families: Vzťah, Miesto, Telo, Poznámka. Each opens its choices as drops in the
      same arc; a chosen one is marked and shown as a small chip under Misty.
- [ ] Vzťah = the life areas (`AREAS`), labelled "S kým / čím"; default "Ja sám/sama"
      (`self`). Top choices: self, partner, work ("kolegovia"), family, friends, pets,
      nature (new area `nature`), then the rest behind "more".
- [ ] Miesto: new optional entry field `place`: home, outside, school, work, community,
      on the way, other. Private: never shared, never sent to the AI, not in snapshots.
- [ ] Telo: opens the body figure (plan 48) as an overlay; a region then a sensation.
- [ ] Poznámka: a single-line field over the keyboard with an inline confirm drop.
- [ ] DB: the project is in alpha; no migration. Bump the DB version and recreate the
      stores (old local data is dropped); backup import rejects an older format.
- [ ] Specs: place (WHAT, WHY private), the nature area, the alpha no-migration note.
- [ ] Check: extend `e2e/composer.spec.ts` (pour, area, place, body, note, confirm, then
      the entry shows them), `npm run check`, Playwright MCP at 390x844.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.
