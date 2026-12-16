<script lang="ts">
  import { untrack } from 'svelte';
  import type { Entry } from '../domain/entry';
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

  let step = $state<'body' | 'area' | 'share'>('body');
  /** The entry as last saved, so the area step keeps the body marks. */
  let current = $state<Entry>(untrack(() => $state.snapshot(entry) as Entry));
</script>

{#if step === 'body'}
  <BodyAfter entry={current} {hue} {kid} onsaved={(e) => (current = e)} ondone={() => (step = 'area')} />
{:else if step === 'area'}
  <AreaAfter entry={current} {kid} onsaved={(e) => (current = e)} ondone={() => (news.peers > 0 && !kid ? (step = 'share') : ondone())} />
{:else}
  <ShareAfter entry={current} onsaved={(e) => (current = e)} {ondone} />
{/if}
