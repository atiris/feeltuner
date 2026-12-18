<script lang="ts">
  import { BODY_MARKS_MAX, newMark, type BodyMark, type BodyRegion } from '../domain/body';
  import { spotRegion } from '../domain/body-spots';
  import BodyMarker, { figureMarks } from './BodyMarker.svelte';
  import BodySpotPanel from './BodySpotPanel.svelte';
  import { idName, spotName, WHOLE } from './body-names';
  import { t } from './i18n.svelte';

  /**
   * The double figure with the spot panel, as `#/body` has them, for the body marks of one
   * feeling record (after a log, in the composer, in the entry sheet). A new mark starts
   * with the record's feelings picked; the figure fills the width it is given.
   */
  interface Props {
    marks: readonly BodyMark[];
    /** The concept ids of the logged feelings, pre-picked on a new mark. */
    feelings: readonly string[];
    kid?: boolean;
    /** The panel opens above a sheet or panel this editor sits in. */
    raised?: boolean;
    onchange: (marks: BodyMark[]) => void;
  }
  let { marks, feelings, kid = false, raised = false, onchange }: Props = $props();

  let editing = $state('');
  let panel = $state(false);

  const keyOf = (m: BodyMark): string => m.spot ?? WHOLE;
  const markAt = (key: string): BodyMark | undefined => marks.find((m) => keyOf(m) === key);
  const full = $derived(marks.length >= BODY_MARKS_MAX);

  function pick(spot: string): void {
    if (!markAt(spot)) {
      if (full) return;
      const region: BodyRegion = spot === WHOLE ? 'whole' : (spotRegion(spot) ?? 'whole');
      onchange([...marks, { ...newMark(region, spot === WHOLE ? undefined : spot), conceptIds: [...feelings] }]);
    }
    editing = spot;
    panel = true;
  }

  const change = (mark: BodyMark): void => onchange(marks.map((m) => (keyOf(m) === keyOf(mark) ? mark : m)));
  const remove = (spot: string): void => {
    panel = false;
    onchange(marks.filter((m) => keyOf(m) !== spot));
  };
</script>

<div class="editor" data-testid="body-editor">
  <div class="labels" aria-hidden="true">
    <span>{t('bodypage.figure.back')}</span>
    <span>{t('bodypage.figure.front')}</span>
  </div>
  <BodyMarker marks={figureMarks(marks)} active={panel ? editing : undefined} label={idName} onpick={pick} />
  <button type="button" class="chip whole" aria-pressed={!!markAt(WHOLE)} disabled={full && !markAt(WHOLE)} onclick={() => pick(WHOLE)}>
    {t('bodypage.whole')}
  </button>
</div>

{#if panel && markAt(editing)}
  <BodySpotPanel
    title={spotName(editing)}
    mark={markAt(editing)!}
    {kid}
    {raised}
    onchange={change}
    onremove={() => remove(editing)}
    onclose={() => (panel = false)}
  />
{/if}

<style>
  .editor {
    display: flex;
    flex-direction: column;
    gap: var(--s-2);
    width: 100%;
    max-width: 30rem;
    margin: 0 auto;
  }
  .labels {
    display: grid;
    grid-template-columns: 1fr 1fr;
    text-align: center;
    font-size: var(--fs-meta);
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--text-dim);
  }
  .whole {
    align-self: center;
  }
</style>
