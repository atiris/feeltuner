<script lang="ts">
  import { untrack } from 'svelte';
  import { getDb } from '../data/db';
  import { updateEntry } from '../data/entries';
  import type { Entry } from '../domain/entry';
  import type { ShareLevel } from '../domain/share';
  import { shareOut } from './share-out';
  import ShareLevelPicker from './ShareLevelPicker.svelte';
  import { t } from './i18n.svelte';

  /** The optional last step of a quick log once someone is paired: who sees this entry. */
  interface Props {
    entry: Entry;
    onsaved: (entry: Entry) => void;
    ondone: () => void;
  }
  let { entry, onsaved, ondone }: Props = $props();

  let level = $state<ShareLevel>(untrack(() => entry.shareLevel));
  let talk = $state(untrack(() => entry.talk === true));
  let error = $state(false);

  async function save(): Promise<boolean> {
    const { talk: _t, ...rest } = $state.snapshot(entry);
    const wasShared = rest.shareLevel !== 'private';
    try {
      const saved: Entry = { ...rest, shareLevel: level, ...(level === 'full' && talk ? { talk: true as const } : {}) };
      await updateEntry(await getDb(), saved);
      if (wasShared || level !== 'private') void shareOut({ talk: saved.talk === true });
      onsaved(saved);
      error = false;
      return true;
    } catch {
      error = true;
      return false;
    }
  }

  async function done(): Promise<void> {
    const wanted = level === 'full' && talk;
    if (wanted !== (entry.talk === true) && !(await save())) return;
    ondone();
  }
</script>

<section class="share" data-testid="share-after">
  <h3>{t('share.after')}</h3>
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <ShareLevelPicker bind:level bind:talk onchange={() => void save()} />
  <button type="button" class="done" onclick={() => void done()}>{t('bodymap.done')}</button>
</section>

<style>
  .share {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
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
  .done {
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
