<script lang="ts">
  import { getDb } from '../data/db';
  import { updateEntry } from '../data/entries';
  import { cleanOther, type AreaId } from '../domain/area';
  import type { Entry } from '../domain/entry';
  import { shareOut } from './share-out';
  import AreaChips from './AreaChips.svelte';
  import { t } from './i18n.svelte';

  /** The skippable area step after a quick save: each change rewrites the saved entry. */
  interface Props {
    entry: Entry;
    kid?: boolean;
    onsaved: (entry: Entry) => void;
    ondone: () => void;
  }
  let { entry, kid = false, onsaved, ondone }: Props = $props();

  let areas = $state<AreaId[]>([]);
  let other = $state('');
  let error = $state(false);

  async function save(): Promise<void> {
    const { areas: _a, areaOther: _o, ...rest } = $state.snapshot(entry);
    const text = areas.includes('other') ? cleanOther(other) : undefined;
    try {
      const saved: Entry = {
        ...rest,
        ...(areas.length ? { areas: $state.snapshot(areas) } : {}),
        ...(text ? { areaOther: text } : {}),
      };
      await updateEntry(await getDb(), saved);
      if (saved.shareLevel !== 'private') void shareOut();
      onsaved(saved);
      error = false;
    } catch {
      error = true;
    }
  }
</script>

<section class="after" data-testid="area-after">
  <h3>{t(kid ? 'area.after.kid' : 'area.after')}</h3>
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <AreaChips profileId={entry.profileId} bind:areas bind:other {kid} onchange={() => void save()} />
  <button type="button" class="done" onclick={ondone}>{t(areas.length ? 'bodymap.done' : 'bodymap.skip')}</button>
</section>

<style>
  .after {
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
