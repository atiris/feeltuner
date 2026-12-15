import {
  LEVEL_PRIOR,
  answerFactor,
  matches,
  model as defaultModel,
  type Answer,
  type Audience,
  type Concept,
  type Model,
  type Question,
} from './model';

/** Share of the total weight the leading 1-3 candidates must hold to end the questions. */
export const CONFIDENT_SHARE = 0.7;
export const MAX_RESULT = 3;
/** Questions asked at most; `dont_know` does not count. */
export const maxQuestions = (audience: Audience): number => (audience === 'kid' ? 3 : 4);
/** The candidates a question has to split, and the ones `dont_know` compares. */
const SPLIT_POOL = 16;
const COMPARE = 3;

export interface Candidate {
  concept: Concept;
  /** Fraction of the total weight, 0..1. */
  share: number;
}

/** What `dont_know` shows: the explanation text and the nearest candidates to compare. */
export interface DontKnow {
  /** Locale key of the explanation. */
  textKey: string;
  candidates: Concept[];
}

interface Step {
  question: string;
  answer: Exclude<Answer, 'dont_know'>;
}

/**
 * The progressive question engine (.specify/emotion-model.md, Question graph): weights
 * over concepts, re-weighted by every answer, never a hard tree. History is a list of
 * answers; every view is recomputed from it, so `back()` is exact.
 */
export class Tune {
  private readonly steps: Step[] = [];
  private weights: number[] = [];
  private readonly concepts: Concept[];

  constructor(
    readonly audience: Audience,
    private readonly m: Model = defaultModel,
  ) {
    // Kids see the core set only; adults everything.
    this.concepts = m.concepts.filter((c) => audience === 'adult' || c.level === 'core');
    this.recompute();
  }

  get asked(): number {
    return this.steps.length;
  }

  private recompute(): void {
    let w = this.concepts.map((c) => LEVEL_PRIOR[c.level]);
    for (const s of this.steps) {
      const q = this.question(s.question);
      w = w.map((x, i) => x * answerFactor(q, s.answer, this.concepts[i]!));
      const sum = w.reduce((a, b) => a + b, 0);
      w = w.map((x) => x / sum);
    }
    const sum = w.reduce((a, b) => a + b, 0);
    this.weights = w.map((x) => x / sum);
  }

  private question(id: string): Question {
    return this.m.questions.find((q) => q.id === id)!;
  }

  /** All candidates, strongest first. */
  ranked(): Candidate[] {
    return this.concepts
      .map((concept, i) => ({ concept, share: this.weights[i]! }))
      .sort((a, b) => b.share - a.share || a.concept.id.localeCompare(b.concept.id));
  }

  /** The leading candidates: up to three, stopping once they hold the confident share. */
  result(): Candidate[] {
    const out: Candidate[] = [];
    let held = 0;
    for (const c of this.ranked()) {
      out.push(c);
      held += c.share;
      if (held >= CONFIDENT_SHARE || out.length === MAX_RESULT) break;
    }
    return out;
  }

  get done(): boolean {
    if (this.steps.length >= maxQuestions(this.audience)) return true;
    if (this.steps.length === 0) return false;
    const top = this.ranked()
      .slice(0, MAX_RESULT)
      .reduce((a, c) => a + c.share, 0);
    return top >= CONFIDENT_SHARE || this.next() === null;
  }

  /** The question to ask now; null when none would still split the candidates. */
  next(): Question | null {
    if (this.steps.length === 0) return this.question(this.m.roots[this.audience]);
    if (this.steps.length >= maxQuestions(this.audience)) return null;
    const askedIds = new Set(this.steps.map((s) => s.question));
    const last = this.question(this.steps[this.steps.length - 1]!.question);
    const options = this.m.questions.filter(
      (q) => q.audience === this.audience && !askedIds.has(q.id) && q.stage >= last.stage,
    );
    const pool = this.ranked().slice(0, SPLIT_POOL);
    const total = pool.reduce((a, c) => a + c.share, 0);
    let best: Question | null = null;
    let bestScore = 0;
    for (const q of options) {
      const p = pool.reduce((a, c) => a + (matches(q.match, c.concept) ? c.share : 0), 0) / total;
      // A fair split of the leaders is the most informative; weight breaks ties.
      const score = 4 * p * (1 - p) * (1 + 0.05 * q.weight);
      if (score > bestScore) {
        best = q;
        bestScore = score;
      }
    }
    return best;
  }

  /**
   * Answers the current question. `dont_know` changes nothing and returns the
   * explanation with the candidates to compare; the same question stays current.
   */
  answer(a: Answer): DontKnow | null {
    const q = this.next();
    if (!q) throw new Error('no question to answer');
    if (a === 'dont_know') {
      return {
        textKey: `question.${q.id}.dont_know`,
        candidates: this.ranked()
          .slice(0, COMPARE)
          .map((c) => c.concept),
      };
    }
    this.steps.push({ question: q.id, answer: a });
    this.recompute();
    return null;
  }

  /** Undoes the last answer; false at the start. */
  back(): boolean {
    if (!this.steps.length) return false;
    this.steps.pop();
    this.recompute();
    return true;
  }
}
