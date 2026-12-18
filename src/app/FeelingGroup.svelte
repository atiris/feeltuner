<script lang="ts">
  import { INTENSITY_DEFAULT, type Feeling } from '../domain/entry';
  import { conceptLabel } from './concept-label';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import FeelingDrill from './FeelingDrill.svelte';
  import { t } from './i18n.svelte';
  import Sheet from './Sheet.svelte';

  /** The feelings of one entry (`.specify/home-and-records.md`, Group): up to five, one body and person answer for all. */
  interface Props {
    feelings: Feeling[];
    kid?: boolean;
    /** The new list; `from` is the drop a new feeling was poured from. */
    onchange: (feelings: Feeling[], from?: Element) => void;
  }
  let { feelings, kid = false, onchange }: Props = $props();

  const MAX = 5;
  let adding = $state(false);
  let path = $state<string[]>([]);

  function remove(id: string): void {
    if (feelings.length > 1) onchange(feelings.filter((f) => f.conceptId !== id));
  }

  function add(id: string, from: Element): void {
    adding = false;
    path = [];
    if (feelings.length >= MAX || feelings.some((f) => f.conceptId === id)) return;
    onchange([...feelings, { conceptId: id, intensity: INTENSITY_DEFAULT }], from);
  }

  function close(): void {
    adding = false;
    path = [];
  }
</script>

<div class="group" data-testid="feeling-group">
  <ul>
    {#each feelings as f (f.conceptId)}
      <li>
        <button
          type="button"
          class="pick"
          data-concept={f.conceptId}
          disabled={feelings.length < 2}
          aria-label={feelings.length < 2 ? conceptLabel(f.conceptId, kid) : t('group.remove').replace('{name}', conceptLabel(f.conceptId, kid))}
          onclick={() => remove(f.conceptId)}
        >
          {#if kid}<FaceDrop concept={f.conceptId} size={48} />{:else}<DropDot concepts={[f.conceptId]} size={48} alive={false} />{/if}
          <span class="name">{conceptLabel(f.conceptId, kid)}</span>
        </button>
      </li>
    {/each}
  </ul>
  {#if feelings.length < MAX}
    <button type="button" class="btn add" data-testid="group-add" onclick={() => (adding = true)}>{t('group.add')}</button>
  {/if}
</div>

{#if adding}
  <Sheet label={t('group.add')} title={t('group.add')} onclose={close}>
    <FeelingDrill aud={kid ? 'kid' : 'adult'} size="panel" bind:path onpour={add} />
  </Sheet>
{/if}

<style>
  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.5rem 0.8rem;
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.4rem 0.8rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .pick {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.15rem;
    min-width: 3.5rem;
    padding: 0.1rem;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .pick:disabled {
    cursor: default;
  }
  .name {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
</style>
