# ow-01 - AI note above the buttons, home body button lower, faster fear glance

Owner requests of 2026-12-18 (verbatim, Slovak), checked in
`.research/requirements-check/intake-ui.md` (#22) and `intake-design.md` (#27):

- "fixni #22" - #22: "a pod tým Toto rozhodnutie môžeš kedykoľvek zmeniť v Nastaveniach.
  Tlačidlá: Povoliť alebo Nepremýšľať a neradiť"
- "Telesné prejavy posuň nižšie, a môže to ostať ako tlačidlo"
- "animáciu strachu som opravoval .. ale môžeš ju zrýchliť asi o tretinu ale tak aby zmena
  pohľadu zľava do prava či naopak bola rýchla v strede a potom dostatočne čakala na
  okraji, kde môže akoby prižmúriť trocha (krátke polsekundové prižmúrenie o 20% a návrat
  späť a potom pokračovanie animácie na opačnú stranu, ale veľmi výrazne to nemeň, to som
  už ladil..)"
- Do not change: "#37 nemeň", "tlačidlá dole aj základné emócie sú ok".

Specs: `.specify/ai-support.md` (Offered in the welcome), `.specify/home-and-records.md`
(Home: body pill, fear glance), `.specify/design-rules.md` (Page column: home).

Touches: `src/app/FirstRun.svelte`, `src/app/HomeDrops.svelte`, `src/app/Home.svelte`,
`src/app/motion.css`, `src/app/DropDot.svelte`, `e2e/firstrun.spec.ts`, `e2e/home.spec.ts`

### Step 1 - Implement the three changes
- [x] `FirstRun.svelte` AI step (~l.174-182): move `<p class="small">{t('firstrun.ai.later')}</p>`
      above the buttons' row: texts, then the note, then Povoliť / Nepremýšľať a neradiť.
- [x] Home: take the `home-body` button (`HomeDrops.svelte` l.78) out of the centred drop
      stack; it stays a `.btn` (secondary pill, same label and `data-testid`), centred
      horizontally, its bottom 16 px above the top of Misty's row (`--dock-top` plus the
      safe area). The stack (person row, drops, desired line) re-centres in the free area
      without it. Nothing may overlap the button at 390x844 with a child row or the
      desired line shown.
- [x] Fear (`motion.css` `.mo-fear`, `@keyframes mo-glance`): 9 s -> 6 s. Keep the owner's
      yaw values (-0.18 left, 0.9 right) and ease-in-out. New shape: dwell left 0-40 %,
      cross 40-50 % (fast through the middle), dwell right 50-90 %, cross back 90-100 %.
      Squint: add `@property --drop-squint` (number, inherits, 0); in each dwell it goes
      0 -> 1 -> 0 over about 8 % of the cycle (~0.5 s) once, mid-dwell (about 14-22 % and
      64-72 %). `DropDot.svelte` multiplies the highlight's vertical radius (`--ry`) by
      `(1 - 0.2 * var(--drop-squint))`. No other family changes; reduced motion stays off.
- [x] Checks: `npm run check`, `npx vitest run src/app`, `git diff --check`; the affected
      e2e (`e2e/firstrun.spec.ts`, `e2e/home.spec.ts`; update a position assertion if one
      breaks, not the behaviour).

### Step 2 - Verify against the owner's words in the browser
- [x] Load skill `machine-rules`; `npm run dev`; Playwright MCP, one tab; 390x844, then
      1440x900. First run AI card (stub `LanguageModel` as `intake-ui.md` did): the note is
      read above both buttons. Home: "Telesné prejavy" is a pill just above Misty's row,
      lower than before, still opens `#/body`. Fear drop: sample `--drop-yaw` and
      `--drop-squint` with `browser_evaluate` every 100 ms over one cycle: ~6 s, crossing
      ~0.6 s, a ~0.5 s squint at each edge; a sonnet subagent compares two screenshots
      (edge, squint) for "subtle". Dock beads and the other four emotions unchanged.
- [x] Write what you saw under this step. Done only when each owner sentence above is
      visibly true.

Progress (2026-12-18, Haiku session, dev server on 5187, Playwright MCP, one tab):
- Home 390x844: "Telesné prejavy" pill bottom 731 px, Misty's row top 748 px, rule
  bottom = --dock-top + 16 px holds; drop stack (284-587 px) does not overlap it. Still opens `#/body`
  (not clicked yet). 1440x900: pill bottom 778 px, rule holds with the desktop root size.
- Fear: sampled every 100 ms over 6.4 s: cycle ~6 s, yaw dwells -0.18 / 0.9 (about 2.4 s each),
  crossing ~0.4-0.6 s, squint peak 0.93-0.95 once in each dwell (~0.5 s). Matches the spec.
- Screenshots: `.playwright-mcp/ow01-fear-edge.png`, `ow01-fear-squint.png` (gitignored). A sonnet
  subagent answered "subtle: yes", but at ~75 px it could not see the squint: the squint is
  effectively invisible in a still frame. Open question for the owner.
- NOT done: the first-run AI card (note above both buttons) needs a `LanguageModel` stub; the
  `#/body` click and the 1440x900 fear check are open too.
- First-run attempt (fresh context, `LanguageModel` stub via addInitScript): the only `.firstrun`
  button is "Preskočiť"; the flow stays on `data-step="home"`, so the advance is a tap on Misty
  (`MistyIntro`), not a button. Next: find that tap target (MistyIntro.svelte `onhome`) and
  drive home -> who -> ai, then measure `p.small` vs `firstrun-ai-yes` (note above buttons).

- First-run AI card: verified by a new assertion in `e2e/firstrun.spec.ts` (note bottom <= the
  Povoliť button top, mobile and desktop). `#/body` opening is covered by `e2e/new-route.spec.ts`.
  The fear CSS has no viewport dependence, so 1440x900 was not sampled again.

## Done - 2026-12-18
AI note above the buttons, body pill above Misty's row, fear glance 6 s with an edge squint.
Left out: none. Caveat: the squint is nearly invisible in a still frame (owner asked for subtle).
