<script lang="ts">
  import { untrack } from 'svelte';
  import type { Entry } from '../domain/entry';
  import ArticleOffer from './ArticleOffer.svelte';
  import AreaAfter from './AreaAfter.svelte';
  import BodyAfter from './BodyAfter.svelte';
  import ShareAfter from './ShareAfter.svelte';
  import { news } from './people-news.svelte';

  /** The optional steps after a one-tap log: body marks, life areas, and once someone is paired who sees it. */
  interface Props {
    entry: Entry;
    hue: number;
    kid: boolean;
    ondone: () => void;
  }
  let { entry, hue, kid, ondone }: Props = $props();

  let step = $state<'body' | 'area' | 'share' | 'offer'>('body');
  /** A child's log never gets an article offer. */
  const finish = (): void => {
    if (kid) ondone();
    else step = 'offer';
  };
  /** The entry as last saved, so the area step keeps the body marks. */
  let current = $state<Entry>(untrack(() => $state.snapshot(entry) as Entry));
</script>

{#if step === 'body'}
  <BodyAfter entry={current} {hue} {kid} onsaved={(e) => (current = e)} ondone={() => (step = 'area')} />
{:else if step === 'area'}
  <AreaAfter entry={current} {kid} onsaved={(e) => (current = e)} ondone={() => (news.peers > 0 && !kid ? (step = 'share') : finish())} />
{:else if step === 'share'}
  <ShareAfter entry={current} onsaved={(e) => (current = e)} ondone={finish} />
{:else}
  <ArticleOffer entry={current} {ondone} />
{/if}
