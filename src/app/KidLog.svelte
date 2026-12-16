<script lang="ts">
  import { saveRewarded } from './reward-state.svelte';
  import { getDb } from '../data/db';
  import { setEntryDeleted } from '../data/entries';
  import { INTENSITY_DEFAULT, moodOf, type Entry } from '../domain/entry';
  import { model } from '../domain/model';
  import type { Profile } from '../domain/profile';
  import AreaAfter from './AreaAfter.svelte';
  import BodyAfter from './BodyAfter.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import { t, type MessageKey } from './i18n.svelte';
import { conceptLabel } from './concept-label';
  import { session } from './session.svelte';
  import Sheet from './Sheet.svelte';
  import { pourIntoDrop } from './stage.svelte';
  import { showToast } from './toast-state.svelte';

  interface Props {
    child: Profile;
    onclose: () => void;
  }
  let { child, onclose }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
  const faces = model.concepts.filter((c) => c.level === 'core').slice(0, 8);
  const title = $derived(t('kidlog.title').replace('{name}', child.name));
  let error = $state(false);
  /** The child's entry just logged, waiting for its optional body marks. */
  let after = $state<Entry | null>(null);
  /** The optional steps after a save: body marks, then life areas. */
  let step = $state<'body' | 'area'>('body');

  /** One tap writes a feeling into the child's profile, marked as logged by the active profile. */
  async function log(conceptId: string, from: Element): Promise<void> {
    const at = from.getBoundingClientRect();
    const entry: Entry = {
      id: crypto.randomUUID(),
      profileId: child.id,
      loggedBy: session.profile.id,
      kind: 'mind',
      time: Date.now(),
      feelings: [{ conceptId, intensity: INTENSITY_DEFAULT }],
      bodyStates: [],
      body: [],
      tag: '',
      note: '',
      shareLevel: 'private',
    };
    error = false;
    try {
      const db = await getDb();
      await saveRewarded(db, entry, moodOf(entry.feelings)!);
      pourIntoDrop(at, conceptId);
      showToast({
        message: `${t('kidlog.saved').replace('{name}', child.name)}: ${conceptLabel(conceptId, true)}`,
        undo: {
          label: t('toast.undo'),
          run: async () => {
            // A body mark written after the undo would bring the entry back.
            if (after?.id === entry.id) onclose();
            await setEntryDeleted(db, entry.id, true);
          },
        },
      });
      step = 'body';
      after = entry;
    } catch {
      error = true;
    }
  }
</script>

<Sheet label={title} {onclose}>
  <div data-testid="kid-log">
    <h3>{title}</h3>
    {#if error}<p class="error" role="alert">{t('log.error')}</p>{/if}
    {#if after}
      {#if step === 'body'}
        <BodyAfter entry={after} hue={moodOf(after.feelings)?.hue ?? 0} kid about={child.name} onsaved={(e) => (after = e)} ondone={() => (step = 'area')} />
      {:else}
        <AreaAfter entry={after} kid onsaved={(e) => (after = e)} ondone={onclose} />
      {/if}
    {:else}
    <ul class="faces">
      {#each faces as c (c.id)}
        <li>
          <button type="button" class="face" data-concept={c.id} onclick={(e) => log(c.id, e.currentTarget)}>
            <FaceDrop concept={c.id} size={64} />
            <span>{conceptLabel(c.id, true)}</span>
          </button>
        </li>
      {/each}
    </ul>
    {/if}
  </div>
</Sheet>

<style>
  h3 {
    margin: 0 0 0.6rem;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  .error {
    color: var(--c-threat);
  }
  .faces {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 0.5rem;
  }
  .face {
    width: 100%;
    min-height: 6.4rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.3rem;
    padding: 0.4rem 0.1rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.14);
    background: rgb(255 255 255 / 0.05);
    cursor: pointer;
  }
</style>
