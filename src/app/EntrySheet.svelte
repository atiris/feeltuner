<script lang="ts">
  import { untrack } from 'svelte';
  import { cleanOther, type AreaId } from '../domain/area';
  import type { BodyMark } from '../domain/body';
  import { INTENSITY_DEFAULT, NOTE_MAX, blendOf, clampIntensity, moodOf, type Entry, type Feeling } from '../domain/entry';
  import NoteCount from './NoteCount.svelte';
  import { searchConcepts } from '../domain/journal';
  import AreaChips from './AreaChips.svelte';
  import BodyMap from './BodyMap.svelte';
  import { dock } from './dock-state.svelte';
  import { dotSize } from './drop-style';
  import DropDot from './DropDot.svelte';
  import { t, type MessageKey } from './i18n.svelte';
import { conceptLabel } from './concept-label';
  import { shareFields, type ShareLevel } from '../domain/share';
  import NeedChips from './NeedChips.svelte';
  import Sheet from './Sheet.svelte';
  import { isGuest } from './session.svelte';
  import ShareLevelPicker from './ShareLevelPicker.svelte';

  interface Props {
    entry: Entry;
    pinned: boolean;
    /** `from` is the rect of the control that saved, where the save pours from. */
    onsave: (next: Entry, from: DOMRect | undefined) => void;
    ondelete: () => void;
    onpin: () => void;
    onwhatnow: () => void;
    onclose: () => void;
  }
  let { entry, pinned, onsave, ondelete, onpin, onwhatnow, onclose }: Props = $props();

  const MAX_FEELINGS = 3;
  const msg = (key: string): string => t(key as MessageKey);
  const audience = dock.kids ? 'kid' : 'adult';

  let feelings = $state<Feeling[]>(untrack(() => entry.feelings.map((f) => ({ ...f }))));
  let tag = $state(untrack(() => entry.tag));
  let note = $state(untrack(() => entry.note));
  let query = $state('');
  let showNote = $state(untrack(() => !!entry.note || !!entry.tag));
  let shareLevel = $state<ShareLevel>(untrack(() => entry.shareLevel));
  let talk = $state(untrack(() => entry.talk === true));
  let needs = $state<string[]>(untrack(() => [...(entry.needs ?? [])]));
  let areas = $state<AreaId[]>(untrack(() => [...(entry.areas ?? [])]));
  let other = $state(untrack(() => entry.areaOther ?? ''));
  let body = $state<BodyMark[]>(untrack(() => entry.body.map((m) => ({ ...m }))));
  /** The time as a local "datetime-local" value; unchanged text keeps the exact stored time. */
  const stamp = (ms: number): string => {
    const d = new Date(ms);
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 16);
  };
  const startStamp = untrack(() => stamp(entry.time));
  let timeText = $state(startStamp);
  const nowStamp = stamp(Date.now());
  const hue = $derived(moodOf(feelings)?.hue ?? 0);
  /** Kid mode and guest sessions never share. */
  const canShare = $derived(!dock.kids && !isGuest());

  const found = $derived(
    feelings.length >= MAX_FEELINGS
      ? []
      : searchConcepts(query, audience, (k) => msg(k))
          .filter((id) => !feelings.some((f) => f.conceptId === id))
          .slice(0, 5),
  );

  function add(conceptId: string): void {
    feelings.push({ conceptId, intensity: INTENSITY_DEFAULT });
    query = '';
  }

  function save(from: DOMRect | undefined): void {
    const [a, b] = feelings;
    const blendId = feelings.length === 2 && a && b ? blendOf(a.conceptId, b.conceptId)?.id : undefined;
    const { blendId: _old, talk: _talk, needs: _needs, areas: _areas, areaOther: _other, ...rest } = $state.snapshot(entry);
    const picked = Date.parse(timeText);
    const time = timeText === startStamp || Number.isNaN(picked) ? entry.time : Math.min(picked, Date.now());
    const text = areas.includes('other') ? cleanOther(other) : undefined;
    onsave(
      {
        ...rest,
        ...(canShare ? shareFields(shareLevel, talk, $state.snapshot(needs)) : {}),
        ...(blendId ? { blendId } : {}),
        time,
        body: $state.snapshot(body),
        ...(areas.length ? { areas: $state.snapshot(areas) } : {}),
        ...(text ? { areaOther: text } : {}),
        feelings: feelings.map((f) => ({ conceptId: f.conceptId, intensity: clampIntensity(f.intensity) })),
        tag: tag.trim(),
        note: note.trim(),
      },
      from,
    );
  }
</script>

<Sheet label={t('entry.title')} {onclose}>
  <form
    onsubmit={(e) => {
      e.preventDefault();
      save(e.submitter?.getBoundingClientRect());
    }}
  >
    <label>
      {t('entry.when')}
      <input type="datetime-local" bind:value={timeText} max={nowStamp} required />
    </label>
    <ul class="feelings" aria-label={t('entry.feelings')}>
      {#each feelings as f, i (f.conceptId)}
        <li>
          <DropDot concepts={[f.conceptId]} size={dotSize(f.intensity, 24, 44)} />
          <span class="name">{conceptLabel(f.conceptId)}</span>
          <input
            type="range"
            min="1"
            max="5"
            step="1"
            bind:value={f.intensity}
            aria-label={`${t('entry.strength')}: ${conceptLabel(f.conceptId)}`}
          />
          <span class="num">{f.intensity}/5</span>
          <button
            type="button"
            class="x"
            disabled={feelings.length === 1}
            aria-label={`${t('entry.remove')}: ${conceptLabel(f.conceptId)}`}
            onclick={() => feelings.splice(i, 1)}>×</button
          >
        </li>
      {/each}
    </ul>
    {#if feelings.length < MAX_FEELINGS}
      <label>
        {t('entry.add')}
        <input type="search" bind:value={query} placeholder={t('log.search.placeholder')} autocomplete="off" />
      </label>
      {#if found.length}
        <div class="actions">
          {#each found as id (id)}
            <button type="button" class="btn soft" onclick={() => add(id)}>+ {conceptLabel(id)}</button>
          {/each}
        </div>
      {/if}
    {/if}
    <fieldset>
      <legend>{t(dock.kids ? 'area.after.kid' : 'area.after')}</legend>
      <AreaChips profileId={entry.profileId} bind:areas bind:other kid={dock.kids} />
    </fieldset>
    <fieldset>
      <legend>{t('bodymap.after')}</legend>
      <BodyMap marks={body} {hue} kid={dock.kids} onchange={(m) => (body = m)} />
    </fieldset>
    {#if entry.loggedBy && entry.loggedBy !== entry.profileId}
      <p class="by" data-testid="logged-by">{t('entry.loggedBy')}</p>
    {/if}
    {#if !dock.kids || showNote}
      <label>
        {t('tune.tag.label')}
        <input type="text" bind:value={tag} maxlength="60" placeholder={t('tune.tag.placeholder')} />
      </label>
      <label>
        {t('tune.note.label')}
        <textarea bind:value={note} rows="3" maxlength={NOTE_MAX}></textarea>
        <NoteCount text={note} />
      </label>
    {:else}
      <button type="button" class="btn soft" onclick={() => (showNote = true)}>{t('entry.addNote')}</button>
    {/if}
    {#if canShare}
      <fieldset>
        <legend>{t('share.title')}</legend>
        <ShareLevelPicker bind:level={shareLevel} bind:talk />
        <NeedChips bind:needs />
      </fieldset>
    {/if}
    <div class="actions">
      <button type="submit" class="btn">{t('entry.save')}</button>
      <button type="button" class="btn soft" onclick={onwhatnow}>{t('whatnow.open')}</button>
      <button type="button" class="btn soft" onclick={onpin}>{pinned ? t('entry.pinned') : t('entry.pin')}</button>
      <button type="button" class="btn soft danger" onclick={ondelete}>{t('entry.delete')}</button>
      <button type="button" class="btn soft" onclick={onclose}>{t('entry.close')}</button>
    </div>
  </form>
</Sheet>

<style>
  form {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  .feelings {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }
  li {
    display: grid;
    grid-template-columns: 2.75rem minmax(4rem, 7rem) 1fr 2.4rem 2.5rem;
    align-items: center;
    gap: 0.5rem;
  }
  fieldset {
    margin: 0;
    padding: 0;
    border: 0;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  legend {
    padding: 0;
    margin-bottom: 0.4rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .by {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .name {
    overflow-wrap: anywhere;
  }
  .num {
    color: var(--text-dim);
    font-variant-numeric: tabular-nums;
    font-size: var(--fs-0);
  }
  .x {
    font: inherit;
    font-size: 1.3rem;
    color: var(--text);
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 50%;
    border: 1px solid rgb(255 255 255 / 0.2);
    background: transparent;
    cursor: pointer;
  }
  .x:disabled {
    opacity: 0.35;
    cursor: default;
  }
  input[type='range'] {
    width: 100%;
    min-width: 0;
  }
</style>
