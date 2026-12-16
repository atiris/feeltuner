<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import { AREA_OTHER_MAX, KID_AREAS, adultPicker, orderAreas, otherKey, ownAreas, type AreaId } from '../domain/area';
  import { t, type MessageKey } from './i18n.svelte';
  import { featureOn } from './profile-state.svelte';

  /** Small chips for "where does it come from", most used first; unknown is always a valid answer. */
  interface Props {
    profileId: string;
    areas: AreaId[];
    other: string;
    kid?: boolean;
    onchange?: () => void;
  }
  let { profileId, areas = $bindable(), other = $bindable(), kid = false, onchange }: Props = $props();

  let history = $state<Awaited<ReturnType<typeof listEntries>>>([]);
  let showMore = $state(false);

  onMount(() => {
    void (async () => {
      try {
        history = await listEntries(await getDb(), profileId);
      } catch {
        history = [];
      }
    })();
  });

  const picker = $derived(
    kid
      ? { main: orderAreas(KID_AREAS.filter((a) => a !== 'unknown'), history), more: [], special: ['unknown' as AreaId] }
      : adultPicker(history),
  );
  const label = (id: AreaId): string => t(`area.${id}` as MessageKey);
  const own = $derived(kid ? [] : ownAreas(history));

  /** A repeated free text is a chip of its own: one tap sets `other` and its text. */
  function toggleOwn(text: string): void {
    if (areas.includes('other') && otherKey(other) === otherKey(text)) {
      toggle('other');
      return;
    }
    if (!areas.includes('other')) areas = [...areas, 'other'];
    other = text;
    onchange?.();
  }

  function toggle(id: AreaId): void {
    areas = areas.includes(id) ? areas.filter((a) => a !== id) : [...areas, id];
    if (id === 'other' && !areas.includes('other')) other = '';
    onchange?.();
  }
</script>

{#snippet chip(id: AreaId)}
  <button
    type="button"
    class="chip"
    class:on={areas.includes(id)}
    aria-pressed={areas.includes(id)}
    data-area={id}
    onclick={() => toggle(id)}
  >
    {label(id)}
  </button>
{/snippet}

{#if featureOn('areas')}
<div class="areas" role="group" aria-label={t('area.title')} data-testid="areas">
  {#each own as o (o.key)}
    {@const on = areas.includes('other') && otherKey(other) === o.key}
    <button type="button" class="chip" class:on aria-pressed={on} data-own={o.key} onclick={() => toggleOwn(o.text)}>{o.text}</button>
  {/each}
  {#each picker.main as id (id)}{@render chip(id)}{/each}
  {#if picker.more.length}
    {#if showMore}
      {#each picker.more as id (id)}{@render chip(id)}{/each}
    {:else}
      <button type="button" class="chip soft" aria-expanded="false" onclick={() => (showMore = true)}>{t('area.more')}</button>
    {/if}
  {/if}
  {#each picker.special as id (id)}{@render chip(id)}{/each}
  {#if areas.includes('other')}
    <input
      type="text"
      class="other"
      bind:value={other}
      maxlength={AREA_OTHER_MAX}
      aria-label={t('area.other.label')}
      placeholder={t('area.other.placeholder')}
      onchange={() => onchange?.()}
    />
  {/if}
</div>
{/if}

<style>
  .areas {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .chip {
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: rgb(255 255 255 / 0.07);
    cursor: pointer;
  }
  .chip.on {
    color: var(--ink-0);
    background: var(--text);
    border-color: transparent;
  }
  .chip.soft {
    border-style: dashed;
  }
  .other {
    flex: 1 1 100%;
    min-height: 2.5rem;
    padding: 0 0.8rem;
    font: inherit;
    color: var(--text);
    border-radius: 0.9rem;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: rgb(255 255 255 / 0.06);
  }
</style>
