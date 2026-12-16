<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listRecords } from '../data/entries';
  import { dayKeyOf } from '../domain/day';
  import { composer, openDayRecord } from './composer-state.svelte';
  import { currentLang, t } from './i18n.svelte';
  import { activeId } from './session.svelte';

  /** One own text of a day, newest day first. */
  interface Item {
    id: string;
    day: string;
    row: 'anchor' | 'wins';
    text: string;
  }

  let items = $state.raw<Item[]>([]);
  let loaded = $state(false);

  /** Reloads when the composer closes, so a fresh day record shows up at once. */
  const open = $derived(composer.open);

  async function load(): Promise<void> {
    try {
      const records = await listRecords(await getDb(), activeId());
      items = records
        .filter((e) => e.kind === 'day' && e.day)
        .sort((a, b) => (a.day! < b.day! ? 1 : a.day! > b.day! ? -1 : 0))
        .flatMap((e) => [
          ...(e.anchor ? [{ id: `${e.id}:anchor`, day: e.day!, row: 'anchor' as const, text: e.anchor }] : []),
          ...(e.wins ?? []).map((text, i) => ({ id: `${e.id}:win:${i}`, day: e.day!, row: 'wins' as const, text })),
        ]);
    } catch {
      items = [];
    }
    loaded = true;
  }

  onMount(() => void load());
  $effect(() => {
    if (!open) void load();
  });

  const dateOf = (day: string): string =>
    new Date(`${day}T12:00`).toLocaleDateString(currentLang(), { day: 'numeric', month: 'long', ...(day.slice(0, 4) === dayKeyOf(Date.now()).slice(0, 4) ? {} : { year: 'numeric' }) });
</script>

<details class="shelf glass-card" data-testid="anchor-shelf">
  <summary>{t('journal.anchors.title')}{items.length ? ` (${items.length})` : ''}</summary>
  {#if loaded && !items.length}
    <p class="muted">{t('journal.anchors.empty')}</p>
  {:else}
    <ul>
      {#each items as item (item.id)}
        <li>
          <button type="button" data-role="anchor-open" aria-label={`${t('journal.anchors.open')}: ${dateOf(item.day)}`} onclick={() => openDayRecord(item.day)}>
            <span class="date">{dateOf(item.day)}</span>
            <span class="text">{item.text}</span>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</details>

<style>
  .shelf {
    margin-bottom: 0.8rem;
    padding: 0.4rem 0.9rem;
  }
  summary {
    min-height: 2.75rem;
    display: flex;
    align-items: center;
    cursor: pointer;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    max-height: 16rem;
    overflow-y: auto;
  }
  button {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    min-height: 2.75rem;
    padding: 0.4rem 0;
    font: inherit;
    color: var(--text);
    text-align: start;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .date {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  button:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
