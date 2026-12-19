Depends on: drops-3-option-drops.md

# Drops 4 - help becomes the Study

WHAT: the help is renamed "Študovňa" / "Study" and its page is the topic search on
top, the main content as the first option drop and the other topics as option drops.
WHY: owner 2026-12-19; spec `.specify/design-rules.md` "Study (help)", "Option drop",
"Drop grid". Affected: `src/app/Help.svelte`, `HelpLink.svelte` if it names the help,
locales (`nav.help`, `helpcenter.*`, header place), `MenuDrawer.svelte`,
`.specify/product.md` and `home-and-records.md` mentions of the help's name. No DB change.

## Decisions

- Names: SK "Študovňa", EN "Study" everywhere the help is named as a place (header,
  bead label, menu, links "open help" -> "open the study"); in-text words like "pomoc"
  in other senses stay.
- Main content: the existing overview/start topic, titled "Ako používať FeelTuner" /
  "How to use FeelTuner", always the first option drop (rose); then the topics in
  their current order, each with a fitting stroke icon. The search pill filters the
  drops live (search pill, not Input with confirm); no hits -> one 13 px dim line.
- Opening a topic is the reading page as now; Back returns to the study grid.
- Remove the feeling drops used as topic marks (Inventory ds-20) here.

### Step 1 - Study page and names
- [x] Rename in locales en/sk and specs; Study page with search and option drops
- [x] e2e: open the study from its bead, search a topic, open it, back
- [x] Playwright MCP 390x844 then 1440x900 (grid, live search, open, back; no console errors)
- [x] `npm run check`, related vitest, `git diff --check`

## Finish

`npm test`, `npm run e2e`; move to `.done/`, commit.

Progress (2026-12-19): Help.svelte is the study: search pill filters OptionDrops live (topic order keeps colours, one stroke icon per topic, no hits -> dim line); the `how` page is titled "How to use FeelTuner". Renamed nav.help, helpcenter.open/search.label, menu.group.about (en/sk). Removed helpcenter.toc/results/more. Search shows topics, no snippets. Option drops now wobble irregularly. Open: live Playwright MCP look (390, 1440), then Finish.

## Done - 2026-12-19

Shipped: help is the Study (search pill, option drops, "How to use FeelTuner" first), names renamed in en/sk, e2e adjusted (`pin.spec.ts` header text). Playwright MCP checked at 390x844 and 1440x900 (grid, live search, open, back). Left out: relay e2e failure unrelated to this plan, in BACKLOG.
