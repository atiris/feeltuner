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
- [ ] Add ~40 concepts with all texts; re-check parents so each family's tree reads
      well when unfolded at 390x844 (no level with more than 8 drops).
- [ ] Blends and questions: new concepts join existing blends only where the blend's
      meaning holds; the question graph reaches every new concept through its parent.
- [ ] `npm test -- model locales` green.

### Step 2 - Positive and mixed families, longing and the additions [opus]
- [ ] Add ~35 concepts (approach, calm, connection, mixed, plus longing, impatience,
      defensiveness, self_compassion, belonging, focus, fulfilment, serenity if step 1
      did not place them).
- [ ] District `match` still assigns every concept to one district (test); the
      composer, search and the city tested at 390x844 with the larger tree
      (Playwright MCP: unfold each family, no overflow, labels fit in sk).
- [ ] `emotion-model.md`: "About 60 concepts" -> the real count; examples updated.

## Finish
`npm run check`, `npm test`, `npm run e2e -- composer journal city`, `git diff --check`;
move to `.todo/.done/`.
