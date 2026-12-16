# 78 - Push texts per message type

Relay phase. Talk answers, help answers ("on my way") and boundary cards travel as `talk`
blobs, so the phone says "<name> wants to talk" for each. Server side:
`feeltuner-server/.todo/02-push-events.md` adds `push` on `POST /v1/talk`.

Depends on: 61-sources-boundaries.md
Parallel: yes
Touches: `docs/server-api.md`, `src/sync/relay.ts`, `src/sync/relay-client.ts`, `src/sync/relay-client.test.ts`, `src/sw.ts`, `src/content/notice.json`
Touch notes: `docs/server-api.md`, `src/sync/relay.ts` (+ test), `src/sw.ts`, `src/content/notice.json`, `.todo/BACKLOG.md`.

### Step 1 - Send the event, show the right text
- [x] Before starting: `../feeltuner-server/.todo/.done/02-push-events.md` exists, else
      write `## Blocked - server plan 02 not done`. Update `docs/server-api.md` (talk
      `push` field, notify events, payload events).
- [x] `sendSealed` passes `push`: `answer` for talk and help answers, `boundary` for a
      boundary card, `none` for a boundary end, `talk` for a request and a note.
- [x] `notice.json` (sk, en): `push.answer` "<name> answered", `push.boundary`
      "<name> needs some space"; `src/sw.ts` uses them; tags keep one notice per person
      and event.
- [x] Remove the backlog line "Answers push as "wants to talk"".
- [x] Check: `npm run check`; relay client unit test sends the right `push` per message.

## Finish
`npm run check`, `npm test`, `npm run e2e -- relay`, `git diff --check`; move to
`.todo/.done/`.

## Done - 2026-12-16
Client sends `push` per talk message (`pushFor`), sw and notice texts cover `answer` and `boundary`, docs updated, backlog line removed. Tags already one per person and event. Not run here: `npm test`, `npm run e2e -- relay` (checkpoint).
