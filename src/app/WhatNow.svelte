<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { getDb, listCompass } from '../data/db';
  import { compassSignals, recentEnv, type EnvChip } from '../domain/compass';
  import { activeId } from './session.svelte';
  import { listEntries, listRecords, updateEntry } from '../data/entries';
  import { listPartner } from '../data/partner';
  import { risingTension, type Circle } from '../domain/people';
  import { partnerGaps } from '../domain/partner';
  import type { RelationshipNeed } from '../domain/share';
  import { cleanAreas } from '../domain/area';
  import { blendOf, type Entry } from '../domain/entry';
  import { model, type Goal } from '../domain/model';
  import { anchorCard, anchorDaysCount, areaStepOf, helpedKey, ledHere, needsSafetyCard, usuallyHelps, withHelped, type AnchorPick } from '../domain/whatnow';
  import { dayKeyOf } from '../domain/day';
  import { getAnchorsShown, markAnchorShown } from '../data/anchors';
  import { listParked } from '../data/parking';
  import { loadHigh, loadPoints, openThoughts, type LoadSignal } from '../domain/parking';
  import { parkHref } from './routes';
  import { featureOn } from './profile-state.svelte';
  import { suggestScenarios, type SupportInput } from '../domain/support';
  import { districtHistory } from '../domain/districts';
  import { trajectory } from '../domain/trajectory';
  import { suggestSupport, type Suggestion } from '../ai/suggest';
  import { initAi, modelAsk } from './ai-state.svelte';
  import { conceptLabel } from './concept-label';
  import { dock } from './dock-state.svelte';
  import SupportCards from './SupportCards.svelte';
  import HelpLink from './HelpLink.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import Sheet from './Sheet.svelte';

  interface Props {
    /** The feelings of an entry or a blend (one tab each when several), or one district. */
    concepts?: string[];
    district?: string;
    /** The entry the "did it help?" taps are stored on; without one there are no taps. */
    entry?: Entry;
    /** A parent reads what to do for a child's feeling: only the "someone close" view, for a child. */
    aboutChild?: boolean;
    onchange?: (next: Entry) => void;
    onclose: () => void;
  }
  let { concepts = [], district, entry, aboutChild = false, onchange, onclose }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
  const kind = $derived(district ? 'district' : 'concept');

  let current = $state<Entry | undefined>(untrack(() => entry));
  let all = $state<Entry[]>([]);
  let rising = $state<Circle[]>([]);
  let gaps = $state<RelationshipNeed[]>([]);
  let anchorDays = $state<number>();
  /** The own anchor or win shown above the scenarios after low days; chosen by the rules only. */
  let anchorPick = $state<AnchorPick | null>(null);
  /** Mental load for the rules: day digits and the count of open parked thoughts, never a text. */
  let load = $state<LoadSignal>();
  /** The environment chips of the last 3 days and the compass signals: ids and digits only, never a note. */
  let env = $state.raw<EnvChip[]>();
  let compass = $state.raw<ReturnType<typeof compassSignals>>({});
  const loadSeen =$derived(!!load && loadHigh(load, Date.now()));
  let historyLoaded = $state(false);
  let active = $state(untrack(() => district ?? concepts[0] ?? ''));
  let tab = $state<'me' | 'close'>(untrack(() => (aboutChild ? 'close' : 'me')));
  /** A child reading its own sheet gets a few steps in a child's words instead of the adult advice. */
  const kidSheet = dock.kids;
  let failed = $state(false);

  const advice = $derived(model.advice.find((a) => a.kind === kind && a.id === active));
  const concept = $derived(model.concepts.find((c) => c.id === active));
  const positive = $derived((concept?.valence ?? 0) > 0);
  const areaStep = $derived(kind === 'concept' ? areaStepOf(cleanAreas(current?.areas)) : undefined);
  const merged = $derived(all.map((e) => (e.id === current?.id ? current : e)));
  const usual = $derived(kind === 'concept' ? usuallyHelps(merged, active) : []);
  const led = $derived(kind === 'concept' && positive ? ledHere(merged, active, current?.id) : []);
  const blend = $derived.by(() => {
    const [a, b] = concepts;
    return concepts.length === 2 && a && b ? blendOf(a, b) : undefined;
  });
  let child = $state(untrack(() => aboutChild));
  /** Where the person's own days are heading: a long stay or a drift toward a worse district. */
  const trend = $derived.by(() => {
    const now = Date.now();
    return trajectory(districtHistory(all, now), now);
  });
  const supportInput = $derived<SupportInput>({
    feelings: (current?.feelings ?? concepts.map((conceptId) => ({ conceptId, intensity: 3 }))).filter(
      (f) => kind === 'concept' && concepts.includes(f.conceptId),
    ),
    bodyStates: current?.bodyStates ?? [],
    body: current?.body ?? [],
    areas: cleanAreas(current?.areas) ?? [],
    districtId: kind === 'district' ? active : null,
    ...(anchorDays !== undefined ? { anchorDays } : {}),
    ...(load ? { load } : {}),
    ...(env ? { env } : {}),
    ...compass,
    history: merged,
    risingTension: rising,
    ...(trend && tab === 'me' ? { dwell: { district: trend.district, days: trend.dwellDays } } : {}),
    ...(trend?.driftToward && tab === 'me' ? { driftToward: trend.driftToward } : {}),
    partnerNeeds: tab === 'me' ? gaps : [],
    audience: tab === 'me' ? 'self' : child ? 'child' : 'close',
  });
  // The rules answer at once; a valid model answer for the same input replaces them when it arrives.
  let fromModel = $state.raw<{ input: SupportInput; result: Suggestion } | null>(null);
  const support = $derived<Suggestion>(
    fromModel?.input === supportInput ? fromModel.result : { ...suggestScenarios(supportInput), engine: 'rules' },
  );
  $effect(() => {
    const input = supportInput;
    const ask = modelAsk();
    // The history is part of the input: asking before it loads would be a wasted prompt.
    if (!ask || !historyLoaded) return;
    const cancel = new AbortController();
    void suggestSupport(input, ask, Date.now(), undefined, undefined, cancel.signal).then((result) => {
      if (!cancel.signal.aborted) fromModel = { input, result };
    });
    return () => cancel.abort();
  });
  const name = $derived(kind === 'district' ? msg(`district.${active}.name`) : conceptLabel(active));
  const key = (suffix: string): string => `advice.${kind}.${active}.${suffix}`;

  onMount(() => {
    void initAi();
    void (async () => {
      try {
        const db = await getDb();
        const profile = current?.profileId ?? activeId();
        all = await listEntries(db, profile);
        const records = await listRecords(db, profile);
        rising = risingTension(records, Date.now());
        if (featureOn('anchors')) {
          anchorDays = anchorDaysCount(records, Date.now());
          const today = dayKeyOf(Date.now());
          const pick = anchorCard(records, Date.now(), await getAnchorsShown(db, profile, today));
          if (pick) {
            anchorPick = pick;
            await markAnchorShown(db, profile, today, pick.id).catch(() => undefined);
          }
        }
        if (featureOn('parking')) {
          const now = Date.now();
          // Parked thoughts are sealed: while the profile is locked only the day digits count.
          const parked = openThoughts(await listParked(db, profile).catch(() => [])).length;
          load = { calm: loadPoints(records, 'calm', now), focus: loadPoints(records, 'focus', now), parked };
        }
        if (featureOn('environment')) env = recentEnv(records, Date.now());
        if (featureOn('compass')) compass = compassSignals(await listCompass(db, profile).catch(() => []));
        // Partner records are sealed: while the profile is locked there is nothing to read.
        gaps = partnerGaps(await listPartner(db, profile).catch(() => []), Date.now());
      } catch {
        all = [];
      }
      historyLoaded = true;
    })();
  });

  async function tap(goal: Goal, helped: boolean): Promise<void> {
    if (!current) return;
    const next = withHelped($state.snapshot(current), active, goal, helped);
    failed = false;
    try {
      dock.mood = (await updateEntry(await getDb(), next)) ?? dock.mood;
    } catch {
      failed = true;
      return;
    }
    current = next;
    onchange?.(next);
  }
</script>

<Sheet label={t('whatnow.title')} {onclose}>
  <div class="head">
    <h3>{t('whatnow.title')}<HelpLink topic="what_now" /></h3>
  </div>

  {#if needsSafetyCard(kind === 'concept' ? concepts : [])}
    <section class="safety" aria-label={t('safety.title')} data-testid="safety">
      <h4>{t('safety.title')}</h4>
      <p>{t('safety.body')}</p>
      <p>{t('safety.sk')}</p>
      <p>{t('safety.intl')}</p>
    </section>
  {/if}

  {#if concepts.length > 1}
    <div class="actions" role="group" aria-label={t('entry.feelings')}>
      {#each concepts as id (id)}
        <button type="button" class="btn soft" aria-pressed={active === id} onclick={() => (active = id)}>
          {msg(`concept.${id}.label`)}
        </button>
      {/each}
    </div>
    {#if blend}
      <p class="muted"><strong>{msg(`blend.${blend.id}.name`)}</strong> - {msg(`blend.${blend.id}.meaning`)}</p>
    {/if}
  {:else}
    <p class="subject"><strong>{name}</strong></p>
  {/if}

  {#if kidSheet}
    <section data-testid="whatnow-kid">
      {#if concept}<p>{msg(`concept.${active}.kid`)}</p>{/if}
      <h4>{t('whatnow.steps')}</h4>
      <ul class="steps">
        {#each [1, 2, 3] as n (n)}
          <li class="step"><p>{msg(`whatnow.kid.${positive ? 'good' : 'hard'}.${n}`)}</p></li>
        {/each}
      </ul>
    </section>
  {:else}
  {#if !aboutChild}
    <div class="tabs" role="tablist">
      <button type="button" role="tab" class="btn soft" aria-selected={tab === 'me'} onclick={() => (tab = 'me')}>
        {t('whatnow.tab.me')}
      </button>
      <button type="button" role="tab" class="btn soft" aria-selected={tab === 'close'} onclick={() => (tab = 'close')}>
        {t('whatnow.tab.close')}
      </button>
    </div>
  {/if}

  {#if advice && tab === 'me'}
    <section>
      <h4>{t('whatnow.tells')}</h4>
      <p>{msg(key('tells'))}</p>
      <h4>{t('whatnow.why')}</h4>
      <p>{msg(key('why'))}</p>
    </section>
    {#if usual.length}
      <p class="usual" data-testid="usual">
        <strong>{t('whatnow.usual')}:</strong>
        {usual.map((g) => msg(`whatnow.goal.${g}`)).join(', ')}
      </p>
    {/if}
    <h4>{t('whatnow.steps')}</h4>
    <ul class="steps">
      {#if loadSeen}
        <li class="step" data-testid="whatnow-park">
          <span class="goal">{t('nav.park')}</span>
          <p>{t('whatnow.park')}</p>
          <a class="btn soft small" href={parkHref()} onclick={onclose}>{t('nav.park')}</a>
        </li>
      {/if}
      {#if areaStep}
        <li class="step" data-area-step={areaStep}>
          <span class="goal">{msg(`area.${areaStep}`)}</span>
          <p>{msg(`whatnow.area.${areaStep}`)}</p>
        </li>
      {/if}
      {#each advice.steps as goal (goal)}
        {@const tapped = current?.helped?.[helpedKey(active, goal)]}
        <li class="step" data-goal={goal}>
          <span class="goal">{msg(`whatnow.goal.${goal}`)}</span>
          <p>{msg(key(`step.${goal}`))}</p>
          {#if current && kind === 'concept'}
            <div class="actions" role="group" aria-label={t('whatnow.didhelp')}>
              <button type="button" class="btn soft small" aria-pressed={tapped === true} onclick={() => tap(goal, true)}>
                {t('whatnow.helped')}
              </button>
              <button type="button" class="btn soft small" aria-pressed={tapped === false} onclick={() => tap(goal, false)}>
                {t('whatnow.nothelped')}
              </button>
            </div>
          {/if}
        </li>
      {/each}
    </ul>
    {#if failed}<p class="muted" role="alert">{t('journal.error')}</p>{/if}
    {#if kind === 'concept' && positive}
      <section>
        <h4>{t('whatnow.led')}</h4>
        <p>{led.length ? `${t('whatnow.led.often')}: ${led.join(', ')}` : t('whatnow.led.prompt')}</p>
      </section>
    {/if}
  {:else if advice}
    <p data-testid="for-close">{msg(key('for_close'))}</p>
    {#if !aboutChild}
      <label class="check">
        <input type="checkbox" bind:checked={child} />
        {t('support.child')}
      </label>
    {/if}
  {/if}

  {#if anchorPick && tab === 'me'}
    <section class="anchor-card" data-testid="whatnow-anchor">
      <p class="muted">{t('whatnow.anchor').replace('{date}', new Date(`${anchorPick.day}T12:00`).toLocaleDateString(currentLang(), { day: 'numeric', month: 'long' }))}</p>
      <p data-role="anchor-pick">{anchorPick.text}</p>
    </section>
  {/if}

  {#key `${tab}.${child}.${active}`}
    <SupportCards result={support} partnerNeed={gaps[0]} />
  {/key}
  {/if}

  <div class="actions">
    <button type="button" class="btn" onclick={onclose}>{t('whatnow.close')}</button>
  </div>
</Sheet>

<style>
  .head h3 {
    display: flex;
    align-items: center;
  }
  .anchor-card {
    margin-block: 0.6rem;
    padding: 0.7rem 0.9rem;
    border: 1px solid rgb(255 255 255 / 0.22);
    border-radius: 1rem;
    background: color-mix(in oklab, var(--ink-0) 45%, transparent);
  }
  .anchor-card p {
    margin: 0;
  }
  h4 {
    margin: 0.6rem 0 0.2rem;
    font-size: var(--fs-0);
    color: var(--text-dim);
    font-weight: 600;
  }
  p {
    margin: 0;
    line-height: 1.5;
  }
  .check {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 2.75rem;
  }
  .subject {
    font-size: var(--fs-1);
  }
  .muted {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .tabs {
    display: flex;
    gap: 0.4rem;
  }
  .tabs button[aria-selected='true'],
  .actions button[aria-pressed='true'] {
    background: rgb(255 255 255 / 0.16);
    border-color: rgb(255 255 255 / 0.55);
  }
  .steps {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .step {
    padding: 0.8rem 1rem;
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.16);
    background: rgb(255 255 255 / 0.05);
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .goal {
    font-size: var(--fs-0);
    font-weight: 600;
    color: var(--text-dim);
  }
  .small {
    min-height: 2.75rem;
    font-size: var(--fs-0);
  }
  .usual {
    padding: 0.6rem 0.9rem;
    border-radius: 1rem;
    background: color-mix(in oklab, var(--c-calm) 22%, transparent);
  }
  .safety {
    padding: 0.9rem 1rem;
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: color-mix(in oklab, var(--c-connection) 24%, transparent);
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .safety h4 {
    margin: 0;
    color: var(--text);
    font-size: var(--fs-1);
  }
</style>
