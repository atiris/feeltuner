<script lang="ts">
  import { getDb } from '../data/db';
  import { updateEntry } from '../data/entries';
  import type { BodyMark } from '../domain/body';
  import { moodOf, type Entry, type Feeling } from '../domain/entry';
  import { shareOut } from './share-out';
  import BodyEditor from './BodyEditor.svelte';
  import { dock } from './dock-state.svelte';
  import FeelingGroup from './FeelingGroup.svelte';
  import { pourIntoDrop } from './stage.svelte';
  import { t } from './i18n.svelte';

  /** The skippable body step after a quick save: each change rewrites the saved entry. */
  interface Props {
    entry: Entry;
    kid?: boolean;
    /** Someone else's feeling (a parent logging for a child): the question names them. */
    about?: string;
    /** Reports the entry as saved, so the next step builds on it. */
    onsaved: (entry: Entry) => void;
    ondone: () => void;
  }
  let { entry, kid = false, about, onsaved, ondone }: Props = $props();

  let marks = $state<BodyMark[]>([]);
  let error = $state(false);

  /** Rewrites the one saved entry; a feeling added to the group pours its colour into Misty. */
  async function save(next: Partial<Pick<Entry, 'body' | 'feelings'>>, pour?: { at: DOMRect; id: string }): Promise<void> {
    const before = marks;
    if (next.body) marks = next.body;
    try {
      const saved = { ...$state.snapshot(entry), ...$state.snapshot(next) };
      await updateEntry(await getDb(), saved);
      if (saved.shareLevel !== 'private') void shareOut();
      if (next.feelings && !about) {
        dock.mood = moodOf(saved.feelings);
        if (pour) pourIntoDrop(pour.at, pour.id);
      }
      onsaved(saved);
      error = false;
    } catch {
      marks = before;
      error = true;
    }
  }

  function regroup(feelings: Feeling[], from?: Element): void {
    const id = feelings.at(-1)!.conceptId;
    void save({ feelings }, from ? { at: from.getBoundingClientRect(), id } : undefined);
  }
</script>

<section class="after" data-testid="body-after">
  <h3>{about ? t('bodymap.after.for').replace('{name}', about) : t('bodymap.after')}</h3>
  <FeelingGroup feelings={entry.feelings} {kid} onchange={regroup} />
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <BodyEditor {marks} feelings={entry.feelings.map((f) => f.conceptId)} {kid} onchange={(m) => void save({ body: m })} />
  <button type="button" class="btn done" class:primary={marks.length > 0} onclick={ondone}>{t(marks.length ? 'bodymap.done' : 'bodymap.skip')}</button>
</section>

<style>
  .after {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  h3 {
    margin: 0;
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .error {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .done {
    align-self: center;
  }
</style>
