# 18b Review and improve 1/5 - Liquid home and Drop

Depends on: 18-improve-1-logging.md
Read: `.specify/liquid-interaction.md`, `.specify/product.md` (principles),
`.research/improve-1.md` (audit rows "Drop refracts", "Home invites play").

## Goal
The liquid part of round 1's focus backlog, one visual unit judged in `#/lab` and on
home at 390x844, then 1440x900. Rules of plan 18 hold: nothing goes to `BACKLOG.md`;
each entry below is fixed here and its `BACKLOG.md` line deleted in the same commit.
A change that makes the liquid feel worse is a regression: compare screenshots
before and after (a subagent judges them in text).

Decisions taken in plan 18 step 1: these three entries form one unit because they
all change the field and Drop shaders and the home stage; splitting them would judge
the look three times.

### Step 1 - Brighter field, livelier home [opus]
- [ ] Owner P1: brighter, more positive background and field; dock drop smaller;
      home shows a few quick-add feeling drops (the profile's usual, `suggestConcepts`)
      without opening the menu - tap one: the rest shift aside and new options appear
      (body, area, done), the log path of `QuickLog.svelte` reused, not duplicated;
      every drop (field, dock, menu, result drops) gets slight random size and shape
      variation, stable per drop.
- [ ] One e2e: quick-add from home logs an entry and undo removes it.

### Step 2 - Refraction and merged pool [opus]
- [ ] P2 Drop refraction: backdrop structure or a stronger lens in
      `src/gfx/shaders/drop.frag.glsl`, judged in `#/lab`.
- [ ] P3 merged pool: calm + connection keeps its teal, no hard cyan sliver inside the
      rim (`src/gfx/shaders/field.frag.glsl`).
- [ ] Static tier and reduced motion still pleasant (no WebGL path checked).

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`;
push, `gh run list` green, the live site opens at 390x844.
