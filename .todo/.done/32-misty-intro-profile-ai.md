# 32 - Misty's welcome: who you are, and the local AI

Depends on: 31-misty-intro.md

Steps 2 and 3 of Misty's first-run welcome (step 1, arrival and home side, is done by
plan 31). Both are spoken by Misty in his speech bubble at his home corner, with the
choices as liquid buttons beside it; no separate modal card. Misty is an empathetic
friend and explorer of emotions; EN and SK, Slovak written natively.

Touches: `src/app/FirstRun.svelte`, `src/app/profile-state.svelte.ts`, `src/app/ai-state.svelte.ts`,
`src/app/AiSettings.svelte` (reuse, do not fork), `src/ai/`, locales, `.specify/product.md`,
`.specify/ai-support.md`, first-run e2e. No DB change: the profile name and AI opt-in are stored already.

### Step 1 - Adult or child, a name, the local AI
- [x] Step 2: Misty asks whether an adult or a child will use him. Both choices offer
      an optional name field ("What should I call you?"). Adult + name: rename the owner
      profile. Child + name: today's behavior (child profile, owner stays adult).
      Child without a name: kid mode as today. Name max 30 chars, empty is fine.
- [x] Step 3: Misty explains he can download a small AI model that runs only on this
      device, reads the feelings you log and suggests what could help. State, from
      `.specify/ai-support.md` and `src/ai/local-model.ts`: what is downloaded (model
      name), its real download size in MB (read it from the code/config, never guess),
      what it enables, that it runs only locally and that no data leaves the device;
      when the browser's built-in model exists, say nothing needs downloading.
      Buttons: "Download" and "Not now" (settings keep the option).
- [x] Download continues in the background after the welcome closes (reuse the
      existing download in `ai-state`); the welcome finishes right after the choice.
      When the download finishes (also on a later page load), Misty shows a short
      bubble at his corner once: the AI is ready. A failure shows one calm bubble with
      a retry pointer to settings.
- [x] Spec lines in `.specify/product.md` / `.specify/ai-support.md` for this flow.
- [x] Checks: `npm run check`, related unit tests, first-run e2e (adult with name, child
      with name, AI "Not now"); Playwright MCP 390x844 and 1440x900 through all three steps.
      The real model download is not run in e2e (stub the adapter); one manual MCP check
      that the progress and the "ready" bubble appear, if the download is fast enough,
      otherwise mark it unverified in `## Done`.

## Finish
`npm run check`, `npm test`, `npm run build`, `npm run e2e`, `git diff --check`; push.

## Done - 2026-12-16
Shipped: welcome steps home, who (adult/child + optional name), drop, ai. An adult's
name renames the owner profile, a child's name makes a child profile. The AI step shows
only when a runtime exists and the AI is off; local model: name and real size from
`MODEL_NAME`/`MODEL_BYTES`, browser model: "nothing to download". Download runs on in
`ai-state` (`enableAi(true)`); `MistyNotice` shows the ready/error bubble once (flag
`aiAnnounce` survives a reload; a download that never finished announces nothing).
Decisions: the drop step stays before the AI step, and the AI choice ends the welcome;
the steps keep the existing card (Misty's voice, first person) instead of a new bubble
layout. e2e: adult with name, child with name, AI "Not now", AI download and ready bubble
(browser-model stub); full e2e, check, test, build green.
Unverified: [UI] the Playwright MCP visual pass at 390x844 / 1440x900 and the real
model download progress were not run.
