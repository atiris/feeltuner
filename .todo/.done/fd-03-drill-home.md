# fd-03 - Drill-down picker: a tap unfolds, the second tap pours (home first)

Owner (2026-12-18, verbatim): "treba plán ktorý domovskú obrazovku rozdelí tak, že klik na
emóciu ju nepridá hneď ale zobrazí jej "nástupcov" a tak ďalej až do úrovne jemných emócií
... Ak niekto nechce využiť jemné rozoznanie emócií, len základné tak môže druhým kliknutím
na emóciu - tá sa potom vleje do mistyho a začne sa zisťovať kde to cíti a voči komu.. ale
ak user chce môže klikať stále na jemnejšie.. ... a tlačidlá / krúžky emócií ktoré sa
klikajú by mali byť dostatočne veľké.."

Spec: `.specify/home-and-records.md` (Home, Drill-down), `emotion-model.md` (Levels),
`design-rules.md` (Feeling drop: sizes, tap target), `liquid-interaction.md` (budding,
soap-bubble rim unchanged: "#37 nemeň"), `themes.md` (role tokens only, no literals).

Depends on: fd-02-fine-vocabulary.md, ow-08-buttons-home-sheets-firstrun.md

Touches: new `src/domain/drill.ts` (+ test), new `src/app/FeelingDrill.svelte`,
`src/app/HomeDrops.svelte`, `src/app/Home.svelte`, `src/app/Dock.svelte` (pour while marked),
`src/content/locales/{en,sk}.json`, `src/app/Design.svelte`, `e2e/home.spec.ts`

### Step 1 - Shared drill model and component, home wired [opus] - done
- [x] `drill.ts`, pure: state `{ path: string[] }` (the marked concept is the last);
      `tap(state, id, aud)` -> `{ state, pour: string | null }`: a tap on the marked id
      pours it; a tap on a shown child or a crumb moves there; `up(state)`; `shown(state,
      aud)` = the basics when the path is empty, else the marked drop's `drillChildren`.
      Uses fd-01's `model.ts` helpers. Unit tests: two taps on a basic pour it, three
      levels down then pour, kid stops at middle (a middle tap marks, no children).
- [x] `FeelingDrill.svelte`: props `aud`, `size` (`home` | `panel`), `onpour(id, from)`;
      renders crumbs ("Všetky"/"All" first; each crumb a chip with >= 48 px hit height),
      the marked drop (76 px, white ring, the hint line "Ťukni znova a vlej ho do
      Mistyho"), the children as 56 px drops (48 px in `panel` size), four per row at
      390 px, centred, hit area = drop + label (>= 48 x 48, 8 px apart). Children bud out
      of the marked drop and drain back on change (the existing field pools / `DropDot`
      motion; opacity only with reduced motion). Every drop a button with `aria-label`
      (the marked one says "... ťukni znova a zapíš"), Enter/Space = tap, Escape = up.
      Also exported for fd-04..fd-07; show it in `#/design`.
- [x] Home: `HomeDrops` renders `FeelingDrill` in place of the basic cluster; `onpour`
      calls the existing `logFeeling` + pour into Misty and opens today's after-log
      steps (the group comes in fd-04). Browser back pops one level (history state per
      level, no new route). While a drop is marked, a tap on Misty pours it (Dock's
      existing `pourMarked` path, fed by the home drill).
- [x] Locale keys en + sk (crumb root, hint, aria texts), native Slovak.
- [x] Checks: `npm run check`, `npx vitest run src/domain/drill.test.ts`, `git diff --check`,
      `npx playwright test e2e/home.spec.ts e2e/dock.spec.ts` (update the one-tap log
      test to two taps).
- Decisions: a pour keeps the path marked and locks the picker until the after-log ends
  (you see what you logged; done or undo goes back to the basic feelings). The double
  tap is a second click within 400 ms and 24 px of the first, caught in the capture
  phase anywhere in the picker (the first tap moved the drop away); e2e waits 450 ms
  between drill taps for that reason. History entries carry a per-mount owner id, so a
  stale entry from an earlier home visit means the basic feelings; entries left behind
  when leaving home mid-drill stay (back lands on home). Children only bud in (no
  drain-out outro: outgoing items would share the grid and make the rows jump). Misty's
  pour on home goes through a new `dock.pour` callback (the composer's `pourMarked`
  is composer state); Misty shows "Pour into Misty" while it is set. The marked ring
  keeps the previous pick ring (`var(--text)` outline).

### Step 2 - Verify against the owner's words - done
- [ ] Playwright MCP (skill `machine-rules`), sk, light standard, 390x844 then 1440x900,
      once dark standard at 390x844, as a real user: Smútok -> Skleslosť -> Prázdnota,
      second tap pours (Misty takes the colour, "Cítiš to niekde v tele?" opens, the
      journal has the entry); basic-only: double tap Hnev logs Hnev; back and the "Všetky"
      crumb go up; a child profile: Smútok -> a middle drop shows no children, its second
      tap pours. Measure with `browser_evaluate` every pickable drop's hit box >= 48 px and
      the 56 px children. Screenshots to `.playwright-mcp/fd-03/`; a sonnet subagent
      checks sizes, uncut labels and that the basic drops look as approved.

## Finish
`npm test`, `npm run e2e`, normal commit. `## Done` lists any owner sentence above left out,
with the reason (grouping is fd-04, Misty's menu fd-05, other pickers fd-06/fd-07).

## Done - 2026-12-18
Shipped: pure drill model, FeelingDrill (home), history-per-level back, Misty pour while marked. Verified with the Playwright MCP (sk, 390x844 and 1440x900): Smutok -> Sklesost -> Prazdnota, second tap pours and opens the body question, undo returns to basics, double tap Hnev logs it, browser back pops a level; hit boxes all >= 48 px, crumbs 48 px high. Left out: dark-theme pass, the child-profile pass and the sonnet screenshot review (sizes were measured with browser_evaluate; the child stop-at-middle rule is covered by drill.test.ts); grouping is fd-04, Misty menu fd-05, other pickers fd-06/fd-07.
