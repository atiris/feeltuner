<script lang="ts">
  import { BODY_SENSATIONS, KID_SENSATIONS, STRENGTH_MAX, type BodyMark, type BodySensation } from '../domain/body';
  import { pathTo } from '../domain/drill';
  import { basicIds, model } from '../domain/model';
  import { orderChoices } from './choice-order';
  import { conceptLabel } from './concept-label';
  import FeelingDrill from './FeelingDrill.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import Scale from './Scale.svelte';
  import Sheet from './Sheet.svelte';

  /**
   * The panel of one marked place (`.specify/home-and-records.md`, Body page): the place
   * name and the close bead on top; under it two narrow columns. Left: how strong, and the
   * body sensations as pills (several at once). Right: the picked feelings and the feeling
   * finder. Every change is stored at once; the close bead only closes.
   */
  interface Props {
    /** The place's name. */
    title: string;
    mark: BodyMark;
    kid?: boolean;
    onchange: (mark: BodyMark) => void;
    onremove: () => void;
    onclose: () => void;
    /** Above the full-screen welcome. */
    raised?: boolean;
  }
  let { title, mark, kid = false, onchange, onremove, onclose, raised = false }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
  const sensations: readonly BodySensation[] = $derived(kid ? KID_SENSATIONS : BODY_SENSATIONS);
  /** "Moderately · 3/5": the words, then the fraction; never a bare digit. */
  const strengthText = (n: number): string => `${msg(`bodypage.strength.${n}`)} · ${n}/${STRENGTH_MAX}`;

  /** A child picks from the core feelings only. */
  const kidCore = new Set(basicIds('kid'));
  let query = $state('');
  const found = $derived(
    orderChoices(
      model.concepts.filter((c) => !mark.conceptIds.includes(c.id) && (!kid || kidCore.has(c.id))).map((c) => ({ id: c.id, label: conceptLabel(c.id) })),
      currentLang(),
      query,
    ).all,
  );

  const toggle = <T extends string>(list: readonly T[], id: T): T[] => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

  /** The drill's place; a found feeling is marked there, its second tap picks it. */
  let path = $state<string[]>([]);
  const aud = $derived(kid ? 'kid' : 'adult');
  function show(id: string): void {
    path = pathTo(id, aud);
    query = '';
  }
  function pick(id: string): void {
    path = [];
    if (!mark.conceptIds.includes(id)) onchange({ ...mark, conceptIds: [...mark.conceptIds, id] });
  }
</script>

<Sheet label={title} {title} {onclose} {raised}>
  <div class="body" data-testid="body-spot-panel">
    <div class="col">
      <Scale
        bind:value={() => mark.strength, (v) => onchange({ ...mark, strength: v })}
        label={t('bodypage.strength')}
        optional={false}
        bare
        format={strengthText}
        scale="strength"
      />
      <div class="pills" role="group" aria-label={t('bodyspot.sensations')}>
        {#each sensations as s (s)}
          <button
            type="button"
            class="chip"
            data-sensation={s}
            aria-pressed={mark.sensations.includes(s)}
            onclick={() => onchange({ ...mark, sensations: toggle(mark.sensations, s) })}
          >
            {msg(`bodymap.sensation.${s}`)}
          </button>
        {/each}
      </div>
    </div>

    <div class="col">
      <div class="pills" role="group" aria-label={t('bodyspot.feelings')} data-testid="body-spot-feelings">
        {#each mark.conceptIds as id (id)}
          <button type="button" class="chip" aria-pressed="true" onclick={() => onchange({ ...mark, conceptIds: toggle(mark.conceptIds, id) })}>
            {conceptLabel(id)}
          </button>
        {/each}
      </div>
      <div class="search">
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
        <input type="search" autocomplete="off" aria-label={t('bodyspot.search')} placeholder={t('bodyspot.search')} bind:value={query} />
      </div>
      {#if query.trim()}
        <ul class="list" aria-label={t('bodyspot.feelings')}>
          {#each found as o (o.id)}
            <li>
              <button type="button" class="row" onclick={() => show(o.id)}>{o.label}</button>
            </li>
          {:else}
            <li class="empty">{t('choice.empty')}</li>
          {/each}
        </ul>
      {:else}
        <FeelingDrill aud={kid ? 'kid' : 'adult'} size="panel" bind:path onpour={pick} />
      {/if}
    </div>
  </div>
  <button type="button" class="btn secondary remove" onclick={() => { onremove(); onclose(); }}>{t('bodypage.remove')}</button>
</Sheet>

<style>
  .body {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: var(--s-4);
    width: 100%;
    max-width: 34rem;
    margin: 0 auto;
  }
  .col {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    min-width: 0;
  }
  .pills {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
  }
  .search {
    position: relative;
  }
  .search > svg {
    position: absolute;
    left: var(--s-3);
    top: 50%;
    width: 18px;
    height: 18px;
    margin-top: -9px;
    fill: none;
    stroke: var(--text-dim);
    stroke-width: 2;
    stroke-linecap: round;
    pointer-events: none;
  }
  input {
    width: 100%;
    height: var(--tap);
    padding: 0 var(--s-3) 0 calc(var(--s-3) + 24px);
    font: inherit;
    font-size: var(--fs-body);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
    appearance: none;
  }
  input::placeholder {
    color: var(--text-dim);
  }
  input::-webkit-search-cancel-button {
    display: none;
  }
  input:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    max-height: 12rem;
    overflow-y: auto;
    overscroll-behavior: contain;
  }
  .row {
    width: 100%;
    min-height: var(--tap);
    padding: 0 var(--s-3);
    font: inherit;
    font-size: var(--fs-row);
    text-align: left;
    color: var(--text);
    background: none;
    border: 0;
    border-radius: 999px;
    cursor: pointer;
  }
  .row:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: -2px;
  }
  @media (hover: hover) and (pointer: fine) {
    .row:hover {
      background: var(--glass-fill-hover);
    }
  }
  .empty {
    padding: var(--s-3);
    color: var(--text-dim);
  }
  .remove {
    align-self: center;
  }
</style>
