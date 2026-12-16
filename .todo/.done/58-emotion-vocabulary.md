# 58 - Emotion vocabulary of about 135 concepts

Spec: `.specify/wellbeing.md` (Emotion vocabulary), `.specify/emotion-model.md` (Concepts,
Tree, Districts). Today 59 concepts; target 130-140. The feelings wheel's words and
categories are a free base, its artwork and arrangement are not copied. Our 9 families
stay; the tree goes up to three levels below the family where natural (a parent has 2+
children, no lonely child, every core concept a top feeling or under a core parent).

Parallel: yes
Touches: `src/content/model.json`, `src/domain/model.test.ts`, `.specify/emotion-model.md`
Touch notes: `src/content/model.json` (concepts, blends, questions, advice, districts match only if a family changes), `src/content/locales/en.json`, `sk.json`, `src/domain/model.test.ts`, `.specify/emotion-model.md` (the count and examples only).

Shared decisions for both steps:
- Every new concept: `id` (snake_case English), family, valence, arousal, appraisal
  tags, `level` (`extended` for common words, `deep` for fine shades; new `core` only
  for longing), parent, 1-4 `similar`, `contrast`, `toward` where a way-out feeling
  exists; texts `label`, `gloss`, `example`, `contrast`, `aliases` (3-6) in en and sk.
  Slovak is written natively: a Slovak word that people say, not a dictionary match;
  when no single word fits, a short phrase ("cítim sa odstrčený").
- An `advice` entry only where the family advice does not fit (e.g. numbness, rage).
  Safety concepts (hopelessness, despair, worthlessness) keep the crisis pointer; add it
  to any new concept of the same weight (e.g. `abandoned` no, `numb` no, `trapped` no).
- Existing ids never change (entries store ids).
- Candidate words (choose, merge near-duplicates, aim for the count; not a must-list):
  threat: nervous, insecure, overwhelmed, frightened, threatened, exposed, dread;
  obstacle: annoyed, impatience, defensiveness, bitter, indignant, furious, provoked,
  humiliated, disrespected, let_down, hostile, critical; rejection: appalled,
  repelled, judgmental, revolted; loss: isolated, abandoned, fragile, powerless,
  numb, tired_of_it, apathy, regret, longing (core, family `connection` if it fits the
  ring better; similar loneliness, felt_overlooked); social: remorse, insecure_self,
  ridiculed, inferior, excluded, self_compassion (positive pole, decide family:
  calm); approach: playful, inspired, eager, energetic, courageous, creative, free,
  successful, focus (flow), fulfilment, excited, optimistic; calm: peaceful, serenity,
  trusting, safe_inside, thankful, tenderness, content_deep; connection: belonging,
  valued, respected, intimate, close, felt_excluded, distant; mixed: startled,
  amazed, perplexed, disillusioned, shocked, bittersweet.

### Step 1 - Negative families: threat, obstacle, rejection, loss, social [opus]
- [x] Add ~40 concepts with all texts; re-check parents so each family's tree reads
      well when unfolded at 390x844 (no level with more than 8 drops).
- [x] Blends and questions: new concepts join existing blends only where the blend's
      meaning holds; the question graph reaches every new concept through its parent.
- [x] `npm test -- model locales` green.

Progress (step 1, 2026-12-16): 35 concepts added (59 -> 94). Threat: nervous, insecure,
dread (worry); threatened, exposed, trapped (fear); overwhelmed, under_pressure (stress).
Obstacle: furious, indignant (> disrespected, wronged), hostile, defensiveness (anger);
impatience, provoked (irritation). Rejection: revolted, appalled (disgust); judgmental,
distrust (disapproval). Loss: melancholy (sadness); isolated, abandoned (loneliness);
regret, let_down (disappointment); discouraged (dejection); new top tired_of_it (> numb,
apathy). Social: humiliated, self_conscious (shame); inferior, like_a_failure
(inadequacy); remorse, self_blame (guilt). Largest level: anger with 8.
Decisions:
- Every new concept has its own advice entry: `modelErrors` (src/domain/model.ts,
  outside Touches) requires one per concept and WhatNow has no family fallback. Step 2
  does the same.
- Merged as near-duplicates: annoyed (irritation), bitter (resentment), frightened
  (fear), powerless (helplessness), fragile (vulnerability), repelled (aversion),
  critical (judgmental), ridiculed (humiliated alias), insecure_self (= insecure, threat).
  Aliases that now name a new concept moved off the old one (anxiety, stress, anger,
  disgust, emptiness, guilt, shame, inadequacy, ...). `loneliness` still carries the
  alias "longing" until step 2 adds the concept.
- Blends are exact pairs (`blendOf`), so a new concept cannot join one; no blend added.
- No new safety concept: none has the weight of hopelessness/panic.
- The reachability test was O(n^2) per answer path and timed out at 94 concepts;
  it now compares against the 4th-largest weight (same rule, O(n log n)).
- Tags of isolated, abandoned, melancholy and numb were tuned so each stays reachable
  within 4 questions.
- Step 2: when self_compassion exists, consider it as `toward` of self_blame/like_a_failure.

### Step 2 - Positive and mixed families, longing and the additions [opus]
- [x] Add ~35 concepts (approach, calm, connection, mixed, plus longing, impatience,
      defensiveness, self_compassion, belonging, focus, fulfilment, serenity if step 1
      did not place them).
- [x] District `match` still assigns every concept to one district (test); the
      composer, search and the city tested at 390x844 with the larger tree
      (Playwright MCP: unfold each family, no overflow, labels fit in sk).
      -> the district test is green; the browser check moved to plan 58b step 2
      (this slot may not run the dev stack or a browser).
- [x] `emotion-model.md`: "About 60 concepts" -> the real count; examples updated.

Progress (step 2, 2026-12-16): 38 concepts added (94 -> 132). Approach: excited, eager
(anticipation); energetic, inspired (enthusiasm); successful, fulfilment (pride);
fascinated, focus "In the flow", creative (curiosity); courageous, determined
(confidence); playful, free (joy). Calm: serenity, relaxed (calm); optimistic, trusting
(hope); tenderness, compassion (affection); self_compassion, forgiving (acceptance).
Connection: new core top longing (> distant, homesick); belonging, respected, valued
(felt_accepted); close, intimate (felt_loved); felt_excluded "Left out" (felt_rejected).
Mixed: startled, amazed, shocked (surprise); perplexed, disoriented "Lost" (confusion);
torn, hesitant (ambivalence); new top disillusioned. Largest level still anger with 8.
Decisions:
- Not added: bittersweet (the blend joy+sadness already names it), safe_inside (=
  felt_safe), content_deep (= serenity), thankful (= gratitude), felt_seen (would be a
  lonely child of felt_heard).
- The blend `longing` (loneliness + nostalgia) keeps its id but is renamed "Missing old
  times" / "Smútok za starými časmi", since the concept longing now has that name.
- self_blame and like_a_failure now point `toward` self_compassion.
- Aliases that now name a new concept moved off the old one (anticipation, enthusiasm,
  amusement, pride, confidence, calm, contentment, relief, affection, awe, hope,
  felt_loved, felt_accepted, felt_safe, felt_rejected, surprise, confusion, loneliness).
- Tags tuned for reachability within 4 questions: eager control low, relaxed social close.
- No new safety concept (shocked is acute but not crisis weight).
- Locale catalogs had mixed CRLF/LF line endings in the working copy; normalised to LF
  (git autocrlf stores them unchanged).
- Outside Touches and now red: `tune.test.ts` (gratitude, shame, loneliness),
  `composer.test.ts` (loss layer and dejection arc got step 1 concepts),
  `journal.test.ts` (nervous, longing became concepts). Queued as
  `58b-tune-large-vocabulary.md` right after this plan; the Finish below runs
  `npm test` with those three files as known failures (Pending trailer).
Checks run: `npx vitest run src/domain/model.test.ts src/content/locales.test.ts` green,
`npm run check` 0 errors, `git diff --check` clean.

## Finish
`npm run check`, `npm test`, `npm run e2e -- composer journal city`, `git diff --check`;
move to `.todo/.done/`.

## Done - 2026-12-16
Shipped: vocabulary grew 59 -> 132 concepts (steps 1 and 2), spec count updated,
model/locales tests green, `npm run check` 0 errors. Full `npx vitest run`: 8 known
failures outside Touches (tune, composer, journal, plus `face.test.ts`: the new core
`longing` makes 9 cores) - all moved to `58b-tune-large-vocabulary.md`. Left out: browser
check (58b step 2) and `npm run e2e` (no stack here).
