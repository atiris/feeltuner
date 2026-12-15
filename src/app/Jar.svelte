<script lang="ts">
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import type { Entry } from '../domain/entry';
  import DropDot from './DropDot.svelte';
  import { t } from './i18n.svelte';
  import { activeId } from './session.svelte';

  interface Props {
    /** Changes whenever a new entry was saved, so the jar reloads. */
    version: number;
  }
  let { version }: Props = $props();

  const WEEK_MS = 7 * 86_400_000;
  let entries = $state<Entry[]>([]);

  $effect(() => {
    void version;
    void (async () => {
      try {
        entries = await listEntries(await getDb(), activeId(), { from: Date.now() - WEEK_MS });
      } catch {
        entries = [];
      }
    })();
  });
</script>

<section class="jar" data-testid="jar" aria-labelledby="jar-title">
  <h3 id="jar-title">{t('jar.title')}</h3>
  {#if entries.length}
    <ul>
      {#each entries as e (e.id)}
        <li><DropDot concepts={[e.feelings[0]!.conceptId]} size={34} /></li>
      {/each}
    </ul>
  {:else}
    <p>{t('jar.empty')}</p>
  {/if}
</section>

<style>
  .jar {
    margin-top: 1rem;
    padding: 0.8rem;
    border-radius: 1.2rem 1.2rem 2rem 2rem;
    border: 1.5px solid rgb(255 255 255 / 0.25);
    background: rgb(255 255 255 / 0.05);
  }
  h3 {
    margin: 0 0 0.5rem;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    gap: 0.2rem;
  }
  p {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
</style>
