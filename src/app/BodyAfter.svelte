<script lang="ts">
  import { getDb } from '../data/db';
  import { updateEntry } from '../data/entries';
  import type { BodyMark } from '../domain/body';
  import type { Entry } from '../domain/entry';
  import { shareOut } from './share-out';
  import BodyMap from './BodyMap.svelte';
  import { t } from './i18n.svelte';

  /** The skippable body step after a quick save: each change rewrites the saved entry. */
  interface Props {
    entry: Entry;
    hue: number;
    kid?: boolean;
    /** Someone else's feeling (a parent logging for a child): the question names them. */
    about?: string;
    /** Reports the entry as saved, so the next step builds on it. */
    onsaved: (entry: Entry) => void;
    ondone: () => void;
  }
  let { entry, hue, kid = false, about, onsaved, ondone }: Props = $props();

  let marks = $state<BodyMark[]>([]);
  let error = $state(false);

  async function change(next: BodyMark[]): Promise<void> {
    const before = marks;
    marks = next;
    try {
      const saved = { ...$state.snapshot(entry), body: next };
      await updateEntry(await getDb(), saved);
      if (saved.shareLevel !== 'private') void shareOut();
      onsaved(saved);
      error = false;
    } catch {
      marks = before;
      error = true;
    }
  }
</script>

<section class="after" data-testid="body-after">
  <h3>{about ? t('bodymap.after.for').replace('{name}', about) : t('bodymap.after')}</h3>
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <BodyMap {marks} {hue} {kid} onchange={(m) => void change(m)} />
  <button type="button" class="chip" onclick={ondone}>{t(marks.length ? 'bodymap.done' : 'bodymap.skip')}</button>
</section>

<style>
  .after {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  h3 {
    margin: 0;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  .error {
    margin: 0;
    color: var(--c-threat);
  }
  .chip {
    align-self: center;
    min-height: 2.75rem;
    padding: 0 1.4rem;
    font: inherit;
    color: var(--ink-0);
    border-radius: 999px;
    border: 0;
    background: var(--text);
    cursor: pointer;
  }
</style>
