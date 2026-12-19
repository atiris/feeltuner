Depends on: refine-1-tracks-choice.md, refine-2-input-confirm.md, refine-3-mixer-me.md, refine-4-welcome-start.md, drops-4-study.md

# Refine 5 - every page follows the manual

WHAT: a sweep of every page against every component entry of
`.specify/design-rules.md` and its look in `#/design`, fixing each deviation. WHY: owner
2026-12-19, rule "Binding" under Components: no page keeps an own variant of a
component. Affected: `src/app/**` pages and components, `.specify/design-rules.md`
(Inventory). No DB change.

## Decisions

- Order: by component entry (buttons, chips, segmented tabs, choice panel, value
  track, text input, input with confirm, toggle, PIN pad, card, sheet, page header,
  toast, colour mixer, welcome wizard). For each, grep the recipe's tell-tales (own
  `border-radius`/`background` on buttons, `<select>`, `type="checkbox"`,
  `type="range"`, own `.card`/`.panel` classes, `h2`/`h3` sizes, red hues on messages,
  inline `rgba(` fills) and open every hit.
- A deviation is replaced by the manual's component or class, never by a new local
  style. Where the manual has no answer, follow the closest entry and add a dated line
  to that entry, never a new component.
- The `## Inventory` list in `design-rules.md` is the starting list: strike each item
  fixed, add what the sweep finds. More than about 15 files of changes left after
  step 1 -> step 2 takes them; if still more, queue `refine-6-design-audit-2.md`
  (same header and decisions) with the rest named.
- Each fixed page is seen with the Playwright MCP at 390x844 (desktop 1440x900 for the
  pages whose layout changes); read as `browser_snapshot`, screenshots only for looks.

### Step 1 - Sweep and fix, first half [opus]
- [ ] Buttons, chips, tabs, choice panel, value track, inputs, toggle: sweep and fix
- [ ] Inventory updated; `npm run check`, related `npx vitest run`, `git diff --check`

### Step 2 - Sweep and fix, second half
- [ ] PIN pad, card, sheet, page header, toast, colour mixer, welcome: sweep and fix
- [ ] Inventory updated; leftovers queued as a follow-up plan if any
- [ ] `npm run check`, related `npx vitest run`, `git diff --check`

## Finish

`npm test`, `npm run e2e` (all); move to `.done/`, commit.
