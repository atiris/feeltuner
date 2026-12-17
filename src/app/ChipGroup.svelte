<script lang="ts" generics="T extends string">
  import { t, type MessageKey } from './i18n.svelte';

  /**
   * One filter group: its chips sit together on one poured glass band (design-rules, filter
   * groups), so a group reads as one thing and the next group stands apart. A group may
   * carry a hint under the band.
   */
  interface Props {
    /** The group's id, its label key `composer.filter.<id>`. */
    id: string;
    options: readonly T[];
    chosen: readonly T[];
    ontoggle: (id: T) => void;
    /** The locale key of a hint line under the band. */
    hint?: MessageKey;
    /** The group's name and the chips' names when they are not filters (`composer.filter.<id>`). */
    title?: string;
    labelOf?: (id: T) => string;
  }
  let { id, options, chosen, ontoggle, hint, title, labelOf }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
</script>

<div class="group">
  <div class="band" role="group" aria-label={title ?? msg(`composer.filter.${id}`)} data-group={id}>
    {#each options as o (o)}
      <button type="button" class="chip" data-filter={o} aria-pressed={chosen.includes(o)} onclick={() => ontoggle(o)}>
        {labelOf ? labelOf(o) : msg(`composer.filter.${o}`)}
      </button>
    {/each}
  </div>
  {#if hint}<p class="hint">{t(hint)}</p>{/if}
</div>

<style>
  .group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }
  /* One continuous poured shape behind the chips; its corners are uneven like a drop's. */
  .band {
    display: flex;
    flex-wrap: wrap;
    width: fit-content;
    max-width: 100%;
    gap: 0.15rem;
    padding: 0.2rem;
    border: 1px solid var(--glass-line);
    border-radius: 1.5rem 1.2rem 1.4rem 1.3rem / 1.3rem 1.5rem 1.2rem 1.4rem;
    background: var(--glass-fill);
    box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.3);
  }
  /* A chip on the band is a bead of it, not a pill of its own. */
  .band .chip {
    border-color: transparent;
    background: transparent;
    backdrop-filter: none;
  }
  .band .chip[aria-pressed='true'] {
    background: var(--glass-strong);
  }
  .hint {
    margin: 0;
    padding: 0 0.6rem;
    font-size: 0.8rem;
    color: var(--text-dim);
  }
</style>
