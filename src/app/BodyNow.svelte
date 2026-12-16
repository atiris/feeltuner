<script lang="ts">
  import { saveRewarded } from './reward-state.svelte';
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries, setEntryDeleted } from '../data/entries';
  import type { BodyMark } from '../domain/body';
  import { INTENSITY_DEFAULT, moodOf, type Entry } from '../domain/entry';
  import { suggestConcepts } from '../domain/journal';
  import BodyMap from './BodyMap.svelte';
  import { dock } from './dock-state.svelte';
  import DropDot from './DropDot.svelte';
  import { t, type MessageKey } from './i18n.svelte';
import { conceptLabel } from './concept-label';
  import { activeId, defaultShare } from './session.svelte';
  import { pourIntoDrop } from './stage.svelte';
  import { showToast } from './toast-state.svelte';

  /** The body first: mark where something sits, then one tap on the feeling saves the entry. */
  const msg = (key: string): string => t(key as MessageKey);
  const audience = dock.kids ? 'kid' : 'adult';
  /** Before a feeling is chosen the figure fills in a quiet blue-violet. */
  const NEUTRAL_HUE = 265;

  let marks = $state<BodyMark[]>([]);
  let usual = $state<string[]>(suggestConcepts([], audience));
  let error = $state(false);

  onMount(() => {
    void (async () => {
      try {
        usual = suggestConcepts(await listEntries(await getDb(), activeId()), audience);
      } catch {
        // The default suggestions stay.
      }
    })();
  });

  async function log(conceptId: string, from: Element): Promise<void> {
    const at = from.getBoundingClientRect();
    if (!marks.length) return;
    const entry: Entry = {
      id: crypto.randomUUID(),
      profileId: activeId(),
      time: Date.now(),
      feelings: [{ conceptId, intensity: INTENSITY_DEFAULT }],
      bodyStates: [],
      body: $state.snapshot(marks),
      tag: '',
      note: '',
      shareLevel: defaultShare(),
    };
    error = false;
    try {
      const mood = moodOf(entry.feelings)!;
      const db = await getDb();
      await saveRewarded(db, entry, mood);
      dock.mood = mood;
      pourIntoDrop(at, conceptId);
      marks = [];
      showToast({
        message: `${t('log.logged')}: ${conceptLabel(conceptId)}`,
        undo: { label: t('toast.undo'), run: async () => void (dock.mood = await setEntryDeleted(db, entry.id, true)) },
      });
    } catch {
      error = true;
    }
  }
</script>

<div class="now" data-testid="body-now">
  <p class="intro">{t('bodynow.intro')}</p>
  <BodyMap {marks} hue={dock.mood?.hue ?? NEUTRAL_HUE} kid={dock.kids} onchange={(m) => (marks = m)} />
  <h3>{t('bodynow.pick')}</h3>
  {#if !marks.length}<p class="intro">{t('bodynow.first')}</p>{/if}
  {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
  <ul class="tiles">
    {#each usual as id (id)}
      <li>
        <button type="button" class="tile" data-concept={id} disabled={!marks.length} onclick={(e) => log(id, e.currentTarget)}>
          <DropDot concepts={[id]} size={40} />
          <span>{conceptLabel(id)}</span>
        </button>
      </li>
    {/each}
  </ul>
</div>

<style>
  .now {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
    max-width: 44rem;
  }
  .intro {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  h3 {
    margin: 0.4rem 0 0;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  .error {
    margin: 0;
    color: var(--c-threat);
  }
  .tiles {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(5.6rem, 1fr));
    gap: 0.5rem;
  }
  .tile {
    width: 100%;
    min-height: 5.4rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.3rem;
    padding: 0.5rem 0.2rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.14);
    background: rgb(255 255 255 / 0.05);
    cursor: pointer;
    overflow-wrap: anywhere;
  }
  /* Waiting for a body mark, still legible: a dashed outline says "not yet", not "gone". */
  .tile:disabled {
    opacity: 0.72;
    border-style: dashed;
    background: transparent;
    cursor: default;
  }
</style>
