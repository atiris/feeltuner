import { featureOn } from './profile-state.svelte';
import { matchPhrase, type PhraseKind, type PhraseOptions, type PhraseRef } from '../domain/phrase-match';
import { modelAsk } from './ai-state.svelte';
import { filterConcepts } from '../domain/filter';
import { finder, kindsOffered } from './composer-state.svelte';
import { t, type MessageKey } from './i18n.svelte';

/** The model is asked once typing pauses; word matching answers at once. */
const MODEL_PAUSE_MS = 600;

/** The active language's text; undefined for a key it lacks, so a key is never matched as words. */
const textOf = (key: string): string | undefined => {
  const v = t(key as MessageKey);
  return v === key ? undefined : v;
};

/**
 * The person's own words, matched to feelings and needs. The phrase lives only in the field
 * that owns this object: never stored, logged or saved.
 */
export class PhraseSearch {
  phrase = $state('');
  refs = $state<PhraseRef[]>([]);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private asking: AbortController | null = null;

  /** The feelings a filter lets through, undefined without one; a filter leaves the needs out. */
  private readonly only: () => ReadonlySet<string> | undefined;

  constructor(only: () => ReadonlySet<string> | undefined = () => undefined) {
    this.only = only;
  }

  private options(): PhraseOptions {
    const audience = featureOn('simpleVocab') ? 'kid' : 'adult';
    const only = this.only();
    if (only) return { audience, kinds: ['concept'], only };
    const offered = kindsOffered();
    const kinds: PhraseKind[] = ['concept'];
    if (offered.includes('people')) kinds.push('need');
    if (offered.includes('partner')) kinds.push('relneed');
    return { audience, kinds };
  }

  /** Matches the phrase now; with the on-device model on, asks it again once typing pauses. */
  run(): void {
    this.stop();
    const opts = this.options();
    this.refs = matchPhrase(this.phrase, textOf, opts).map(({ kind, id }) => ({ kind, id }));
    const ask = modelAsk();
    if (!ask || !this.phrase.trim()) return;
    const words = this.phrase;
    this.timer = setTimeout(async () => {
      const cancel = new AbortController();
      this.asking = cancel;
      // Loaded only when the model is on: the prompt module carries the English labels.
      const { findByPhrase } = await import('../ai/suggest');
      if (cancel.signal.aborted) return;
      const found = await findByPhrase(words, textOf, opts, ask, undefined, undefined, cancel.signal);
      if (!cancel.signal.aborted) this.refs = found.refs;
    }, MODEL_PAUSE_MS);
  }

  /** Cancels a pending or running model question. */
  stop(): void {
    clearTimeout(this.timer);
    this.asking?.abort();
    this.asking = null;
  }

  /** Forgets the words. */
  clear(): void {
    this.stop();
    this.phrase = '';
    this.refs = [];
  }
}

/** The finder's own words on home, narrowed by its filter toggles; forgotten when the finder closes. */
export const finderWords = new PhraseSearch(() =>
  finder.filter.length ? new Set(filterConcepts(finder.filter, featureOn('simpleVocab') ? 'kid' : 'adult').map((c) => c.id)) : undefined,
);
