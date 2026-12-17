<script lang="ts">
  import { untrack } from 'svelte';
  import type { Entry } from '../domain/entry';
  import ArticleOffer from './ArticleOffer.svelte';
  import AreaAfter from './AreaAfter.svelte';
  import BodyAfter from './BodyAfter.svelte';
  import ShareAfter from './ShareAfter.svelte';
  import { conceptLabel } from './concept-label';
  import { t } from './i18n.svelte';
  import { news } from './people-news.svelte';

  /** The optional steps after a one-tap log: body marks, life areas, and once someone is paired who sees it. */
  interface Props {
    entry: Entry;
    hue: number;
    kid: boolean;
    /** Deletes the saved entry: the secondary pill of the "saved" line. */
    undo: () => Promise<void>;
    ondone: () => void;
  }
  let { entry, hue, kid, undo, ondone }: Props = $props();

  let step = $state<'body' | 'area' | 'share' | 'offer'>('body');
  /** A child's log never gets an article offer. */
  const finish = (): void => {
    if (kid) ondone();
    else step = 'offer';
  };
  /** The entry as last saved, so the area step keeps the body marks. */
  let current = $state<Entry>(untrack(() => $state.snapshot(entry) as Entry));
</script>

<p class="saved" role="status">
  <span>{t('log.logged')}: {entry.feelings.map((f) => conceptLabel(f.conceptId)).join(', ')}</span>
  <button type="button" class="btn" onclick={() => void undo()}>{t('toast.undo')}</button>
</p>
{#if step === 'body'}
  <BodyAfter entry={current} {hue} {kid} onsaved={(e) => (current = e)} ondone={() => (step = 'area')} />
{:else if step === 'area'}
  <AreaAfter entry={current} {kid} onsaved={(e) => (current = e)} ondone={() => (news.peers > 0 && !kid ? (step = 'share') : finish())} />
{:else if step === 'share'}
  <ShareAfter entry={current} onsaved={(e) => (current = e)} ondone={finish} />
{:else}
  <ArticleOffer entry={current} {ondone} />
{/if}

<style>
  .saved {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.8rem;
    margin: 0 0 0.6rem;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
</style>
