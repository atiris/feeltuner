<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb, listCompass } from '../data/db';
  import { listReco } from '../data/reco-log';
  import { whatHelped, type RecoEvent } from '../domain/reco-log';
  import type { Entry } from '../domain/entry';
  import { bodyHeat, bodyTop, type BodyRegion } from '../domain/body';
  import { listPartner } from '../data/partner';
  import { cleanValues, compassLine, type CompassRecord } from '../domain/compass';
  import { envPatterns, insights, partnerGive, sourcePatterns, type Insight } from '../domain/insights';
  import { rewards } from '../domain/rewards';
  import { featureOn } from './profile-state.svelte';
  import { activeId, isGuest, session } from './session.svelte';
  import type { PartnerEntry } from '../domain/partner';
  import { sourceLabel } from './source-label';
  import { FAMILY_IDS, model, scenarioTitleKey, type FamilyId } from '../domain/model';
  import BodyFigure from './BodyFigure.svelte';
  import { sideOf, type Side } from './body-figure';
  import { dock } from './dock-state.svelte';
  import { areaStats, conceptTagTable, familyShares, intensityTrend, topConcepts, type Bucket } from '../domain/stats';
  import { personAverages } from '../domain/people';
  import { groupName, loadPeople, personName } from './people-list.svelte';
  import { DAY_VALUE_MAX, dayKeyOf, dayLines, shiftDay } from '../domain/day';
  import { conceptCss } from './drop-style';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
  import { openComposer } from './composer-state.svelte';

  interface Props {
    entries: Entry[];
    /** The day records, for a line per rated area. */
    days: Entry[];
    /** The people records, for the per person averages. */
    circles: Entry[];
    /** Too few entries for patterns: show an invitation instead. */
    sparse: boolean;
  }
  let { entries, days, circles, sparse }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
  const W = 320;
  const H = 150;
  const PAD = { l: 26, r: 8, t: 8, b: 22 };

  let bucket = $state<Bucket>('week');

  const shares = $derived(familyShares(entries, bucket).filter((s) => s.count > 0));
  const trend = $derived(intensityTrend(entries, bucket).filter((p) => p.mean !== null));
  const top = $derived(topConcepts(entries, 6));
  const table = $derived(conceptTagTable(entries, 5, 4));
  const used = $derived(FAMILY_IDS.filter((f) => shares.some((s) => s.shares[f] > 0)));

  const x = (i: number, n: number): number => PAD.l + (n < 2 ? (W - PAD.l - PAD.r) / 2 : (i / (n - 1)) * (W - PAD.l - PAD.r));
  const y = (v: number, min: number, max: number): number => PAD.t + (1 - (v - min) / (max - min)) * (H - PAD.t - PAD.b);

  /** A smooth path through the points: cubic segments with horizontal handles. */
  function smooth(pts: [number, number][]): string {
    if (!pts.length) return '';
    let d = `M${pts[0]![0]},${pts[0]![1]}`;
    for (let i = 1; i < pts.length; i++) {
      const [x0, y0] = pts[i - 1]!;
      const [x1, y1] = pts[i]!;
      const mx = (x0 + x1) / 2;
      d += `C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
    }
    return d;
  }

  /** Stacked areas: one closed shape per family, bottom edge forward, top edge back. */
  const areas = $derived.by(() => {
    // One bucket only: draw it twice so the stream is a band, not a point.
    const cols = shares.length === 1 ? [shares[0]!, shares[0]!] : shares;
    const n = cols.length;
    const base = new Array<number>(n).fill(0);
    return used.map((f: FamilyId) => {
      const lower = base.map((v, i) => [x(i, n), y(v, 0, 1)] as [number, number]);
      cols.forEach((s, i) => (base[i]! += s.shares[f]));
      const upper = base.map((v, i) => [x(i, n), y(v, 0, 1)] as [number, number]);
      const back = [...upper].reverse();
      const edge = smooth(back);
      return {
        family: f,
        d: `${smooth(lower)}L${back[0]![0]},${back[0]![1]}${edge.slice(edge.indexOf('C'))}Z`,
      };
    });
  });

  const line = $derived(trend.map((p, i) => [x(i, trend.length), y(p.mean!, 1, 5)] as [number, number]));
  const label = (start: number): string =>
    new Date(start).toLocaleDateString(currentLang(), bucket === 'month' ? { month: 'short' } : { day: 'numeric', month: 'short' });
  const ticks = (n: number): number[] => (n <= 4 ? [...Array(n).keys()] : [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1]);
  /** The first and last tick lean inward so their labels stay inside the chart. */
  const anchor = (i: number, n: number): 'start' | 'middle' | 'end' => (n > 1 && i === 0 ? 'start' : n > 1 && i === n - 1 ? 'end' : 'middle');
  /** "Where feelings live" looks back about as far as the chosen grouping shows. */
  const HEAT_DAYS: Record<Bucket, number> = { week: 28, month: 180 };
  /** "all" or one family whose marks the body figure shows. */
  let bodyFamily = $state<'all' | FamilyId>('all');
  const NEUTRAL_HUE = 250;
  const heat = $derived.by(() => {
    const now = Date.now();
    const from = now - HEAT_DAYS[bucket] * 86_400_000;
    const byFamily = bodyHeat(entries, from, now, model);
    const families = FAMILY_IDS.filter((f) => byFamily.has(f));
    const chosen = bodyFamily !== 'all' && families.includes(bodyFamily) ? bodyFamily : 'all';
    const counts = new Map<BodyRegion, number>();
    for (const f of chosen === 'all' ? families : [chosen]) {
      for (const [r, n] of byFamily.get(f)!) counts.set(r, (counts.get(r) ?? 0) + n);
    }
    const max = Math.max(1, ...counts.values());
    const fills = Object.fromEntries([...counts].map(([r, n]) => [r, n / max]));
    const back = [...counts.keys()].some((r) => sideOf(dock.kids, r) === 'back');
    const sides: Side[] = back ? ['front', 'back'] : ['front'];
    const hue = chosen === 'all' ? NEUTRAL_HUE : model.families.find((f) => f.id === chosen)!.color.h;
    const places = bodyTop(entries, from, now, model, chosen === 'all' ? undefined : chosen);
    return { families, chosen, fills, sides, hue, places, any: counts.size > 0 };
  });
  const noticed = $derived(insights(entries, Date.now(), model));
  /** "Nature + went with Harbor on 6 of 8 days": a count, never a cause. */
  const sourceLines = $derived.by(() => {
    if (!featureOn('sources')) return [];
    return sourcePatterns([...entries, ...days], rewards(entries, model).days).map((p) =>
      msg('stats.sources.line')
        .replaceAll('{tag}', sourceLabel(p.tag, dock.kids))
        .replaceAll('{sign}', p.sign)
        .replaceAll('{district}', msg(`district.${p.district}.${dock.kids ? 'kidName' : 'name'}`))
        .replaceAll('{n}', String(p.n))
        .replaceAll('{m}', String(p.of)),
    );
  });
  const envLines = $derived.by(() => {
    if (!featureOn('environment')) return [];
    return envPatterns(days, rewards(entries, model).days).map((p) =>
      msg('stats.env.line')
        .replaceAll('{tag}', msg(`env.${p.chip}`))
        .replaceAll('{district}', msg(`district.${p.district}.${dock.kids ? 'kidName' : 'name'}`))
        .replaceAll('{n}', String(p.n))
        .replaceAll('{m}', String(p.of)),
    );
  });

  /** The compass records of the profile; each chosen value's weekly means, two weeks or more. */
  let compass = $state<CompassRecord[]>([]);
  onMount(() => {
    if (dock.kids || !featureOn('compass')) return;
    void getDb()
      .then((db) => listCompass(db, activeId()))
      .then((r) => (compass = r))
      .catch(() => undefined);
  });
  /** The sealed partner records, for the pattern of what the person would like to give; nothing while locked or for a guest. */
  let partner = $state<PartnerEntry[]>([]);
  onMount(() => {
    if (dock.kids || isGuest() || !featureOn('partner')) return;
    void getDb()
      .then((db) => listPartner(db, activeId()))
      .then((r) => (partner = r))
      .catch(() => undefined);
  });
  const giveLine = $derived.by(() => {
    const g = partnerGive(partner, Date.now());
    return g && msg('stats.give.line').replaceAll('{need}', msg(`relneed.${g.need}`)).replaceAll('{n}', String(g.n)).replaceAll('{m}', String(g.of));
  });
  /** The profile's recommendation log, for "What helped you": scenarios with 3+ offers and a helped outcome. */
  let reco = $state<RecoEvent[]>([]);
  onMount(() => {
    void getDb()
      .then((db) => listReco(db, activeId()))
      .then((r) => (reco = r))
      .catch(() => undefined);
  });
  const helpedLines = $derived(
    whatHelped(reco).flatMap(({ scenarioId, helped, offered }) => {
      if (!model.scenarios.some((s) => s.id === scenarioId)) return [];
      // The title as the person saw it last: the newest event's variant.
      const variant = reco.findLast((e) => e.scenarioId === scenarioId)!.variant;
      return [
        msg('stats.helped.line')
          .replaceAll('{title}', msg(scenarioTitleKey(scenarioId, variant)))
          .replaceAll('{n}', String(helped))
          .replaceAll('{m}', String(offered)),
      ];
    }),
  );
  const compassLines = $derived(
    cleanValues(session.profile.values).flatMap((value) => {
      const points = compassLine(compass, value);
      return points.length < 2
        ? []
        : [msg('stats.compass.line').replaceAll('{value}', msg(`value.${value}`)).replaceAll('{line}', points.map((p) => p.mean.toFixed(1)).join(' → '))];
    }),
  );
  function sentence(i: Insight): string {
    const fill = (key: string, extra: Record<string, string>): string =>
      Object.entries({ n: String(i.n), m: String(i.of), ...extra }).reduce((txt, [k, v]) => txt.replaceAll(`{${k}}`, v), msg(key));
    switch (i.kind) {
      case 'areaHard':
      case 'areaSoft':
        return fill(`insight.${i.kind}`, { area: msg(`area.${i.area}`) });
      case 'body':
        return fill('insight.body', {
          family: msg(`family.${i.family}.name`),
          region: msg(`bodymap.region.${i.region}`),
          sensation: msg(`bodymap.sensation.${i.sensation}`),
        });
      case 'daypart':
        return fill('insight.daypart', { part: msg(`insight.part.${i.part}`) });
    }
  }
  const lifeAreas = $derived.by(() => {
    const from = Date.now() - HEAT_DAYS[bucket] * 86_400_000;
    return areaStats(entries.filter((e) => e.time >= from));
  });
  /** A line per rated day area over the window, x by date, y the digit 0-9. */
  const LINE_W = 200;
  const LINE_H = 40;
  const dayRows = $derived.by(() => {
    const span = HEAT_DAYS[bucket];
    const first = shiftDay(dayKeyOf(Date.now()), -(span - 1));
    const at = (day: string): number => Math.round((new Date(`${day}T12:00`).getTime() - new Date(`${first}T12:00`).getTime()) / 86_400_000);
    const lines = dayLines(days.filter((d) => d.day !== undefined && d.day >= first));
    return [...lines].map(([area, points]) => ({
      area,
      last: points.at(-1)!.value,
      pts: points.map((p) => [6 + (at(p.day) / Math.max(1, span - 1)) * (LINE_W - 12), 4 + (1 - p.value / DAY_VALUE_MAX) * (LINE_H - 8)] as [number, number]),
    }));
  });
  const maxTop =$derived(Math.max(1, ...top.map((c) => c.count)));
  /** Per person (or whole group) the 30-day warmth and tension, once there are enough records. */
  const peopleRows = $derived(
    personAverages(circles, Date.now()).map((a) => {
      const one = (v: number | undefined): string => (v === undefined ? '–' : v.toLocaleString(currentLang(), { maximumFractionDigits: 1 }));
      return {
        key: `${a.groupId}:${a.personId ?? ''}`,
        name: [groupName(a.groupId) ?? t('peoplerec.groupGone'), ...(a.personId === null ? [] : [personName(a.personId) ?? t('peoplerec.personGone')])].join(' · '),
        warmth: one(a.warmth),
        tension: one(a.tension),
      };
    }),
  );
  $effect(() => void loadPeople());
</script>

{#snippet dayChart()}
  {#if dayRows.length}
    <section data-testid="stats-days">
      <h3>{t('stats.days')}</h3>
      <ul class="day-lines">
        {#each dayRows as row (row.area)}
          <li data-area={row.area}>
            <span class="day-name">{msg(`day.area.${row.area}`)}</span>
            <svg viewBox="0 0 {LINE_W} {LINE_H}" role="img" aria-label={msg(`day.area.${row.area}`)}>
              <path class="trend" d={smooth(row.pts)} />
              {#each row.pts as p, i (i)}<circle cx={p[0]} cy={p[1]} r="2.5" />{/each}
            </svg>
            <span class="day-last">{row.last}</span>
          </li>
        {/each}
      </ul>
      <p class="note">{t('stats.days.note').replace('{n}', String(HEAT_DAYS[bucket]))}</p>
    </section>
  {/if}
{/snippet}

{#snippet peopleChart()}
  {#if peopleRows.length}
    <section data-testid="stats-people">
      <h3>{t('stats.people')}</h3>
      <ul class="people-lines">
        {#each peopleRows as row (row.key)}
          <li data-person={row.key}>
            <span class="day-name">{row.name}</span>
            <span>{t('stats.people.row').replace('{w}', row.warmth).replace('{t}', row.tension)}</span>
          </li>
        {/each}
      </ul>
      <p class="note">{t('stats.people.note')}</p>
    </section>
  {/if}
{/snippet}

{#if sparse}
  <div class="invite">
    <p>{t('stats.sparse')}</p>
    <button type="button" class="chip" onclick={openComposer}>{t('city.empty.cta')}</button>
  </div>
  {@render dayChart()}
  {@render peopleChart()}
{:else}
  <div class="stats">
    <div class="seg range-seg" role="group" aria-label={t('stats.range')}>
      <button type="button" aria-pressed={bucket === 'week'} onclick={() => (bucket = 'week')}>{t('stats.week')}</button>
      <button type="button" aria-pressed={bucket === 'month'} onclick={() => (bucket = 'month')}>{t('stats.month')}</button>
    </div>

    {#if sourceLines.length}
      <section class="notice" data-testid="stats-sources">
        <h3>{t('stats.sources')}</h3>
        <ul>
          {#each sourceLines as line (line)}<li>{line}</li>{/each}
        </ul>
        <p class="note">{t('stats.sources.note')}</p>
      </section>
    {/if}

    {#if envLines.length}
      <section class="notice" data-testid="stats-env">
        <h3>{t('stats.env')}</h3>
        <ul>
          {#each envLines as line (line)}<li>{line}</li>{/each}
        </ul>
        <p class="note">{t('stats.env.note')}</p>
      </section>
    {/if}

    {#if compassLines.length}
      <section class="notice" data-testid="stats-compass">
        <h3>{t('stats.compass')}</h3>
        <ul>
          {#each compassLines as line (line)}<li>{line}</li>{/each}
        </ul>
      </section>
    {/if}

    {#if giveLine}
      <section class="notice" data-testid="stats-give">
        <h3>{t('stats.give')}</h3>
        <ul>
          <li>{giveLine}</li>
        </ul>
      </section>
    {/if}

    {#if helpedLines.length}
      <section class="notice" data-testid="stats-helped">
        <h3>{t('stats.helped')}</h3>
        <ul>
          {#each helpedLines as line (line)}<li>{line}</li>{/each}
        </ul>
        <p class="note">{t('stats.helped.note')}</p>
      </section>
    {/if}

    {#if noticed.length}
      <section class="notice" data-testid="stats-notice">
        <h3>{t('stats.notice')}</h3>
        <ul>
          {#each noticed as i (i.kind)}<li>{sentence(i)}</li>{/each}
        </ul>
        <p class="note">{t('stats.notice.note')}</p>
      </section>
    {/if}

    {@render dayChart()}
    {@render peopleChart()}

    <section>
      <h3>{t('stats.shares')}</h3>
      <svg viewBox="0 0 {W} {H}" role="img" aria-label={t('stats.shares')} data-testid="stats-shares">
        {#each areas as a (a.family)}
          <path d={a.d} fill="var(--c-{a.family})" fill-opacity="0.85" />
        {/each}
        {#each ticks(shares.length) as i (i)}
          <text x={x(i, shares.length)} y={H - 6} text-anchor={anchor(i, shares.length)}>{label(shares[i]!.start)}</text>
        {/each}
        <text x="2" y={y(1, 0, 1) + 8}>100%</text>
        <text x="2" y={y(0, 0, 1)}>0</text>
      </svg>
      <ul class="legend">
        {#each used as f (f)}
          <li><i style:background="var(--c-{f})"></i>{msg(`family.${f}.name`)}</li>
        {/each}
      </ul>
    </section>

    <section>
      <h3>{t('stats.intensity')}</h3>
      <svg viewBox="0 0 {W} {H}" role="img" aria-label={t('stats.intensity')} data-testid="stats-intensity">
        {#each [1, 3, 5] as v (v)}
          <line class="grid" x1={PAD.l} x2={W - PAD.r} y1={y(v, 1, 5)} y2={y(v, 1, 5)} />
          <text x="2" y={y(v, 1, 5) + 4}>{v}</text>
        {/each}
        <path class="trend" d={smooth(line)} />
        {#each line as p, i (i)}
          <circle cx={p[0]} cy={p[1]} r="3" />
        {/each}
        {#each ticks(trend.length) as i (i)}
          <text x={x(i, trend.length)} y={H - 6} text-anchor={anchor(i, trend.length)}>{label(trend[i]!.start)}</text>
        {/each}
      </svg>
    </section>

    <section>
      <h3>{t('stats.top')}</h3>
      <ul class="bars">
        {#each top as c (c.conceptId)}
          <li>
            <span class="name">{msg(`concept.${c.conceptId}.label`)}</span>
            <span class="bar"><i style:width="{(c.count / maxTop) * 100}%" style:background={conceptCss(c.conceptId)}></i></span>
            <span class="num">{c.count}</span>
          </li>
        {/each}
      </ul>
    </section>

    <section data-testid="stats-body">
      <h3>{t('stats.body')}</h3>
      {#if heat.any}
        <div class="range" role="group" aria-label={t('stats.body.family')}>
          <button type="button" class="chip" aria-pressed={heat.chosen === 'all'} onclick={() => (bodyFamily = 'all')}>{t('stats.body.all')}</button>
          {#each heat.families as f (f)}
            <button type="button" class="chip" aria-pressed={heat.chosen === f} onclick={() => (bodyFamily = f)}>{msg(`family.${f}.name`)}</button>
          {/each}
        </div>
        <span class="figures big">
          {#each heat.sides as side (side)}
            <BodyFigure {side} fills={heat.fills} hue={heat.hue} height={230} kid={dock.kids} />
          {/each}
        </span>
        <ol class="places">
          {#each heat.places as p (p.region)}
            <li>
              {t('stats.body.place')
                .replace('{region}', msg(`bodymap.region.${p.region}`))
                .replace('{sensation}', msg(`bodymap.sensation.${p.sensation}`))
                .replace('{n}', String(p.count))}
            </li>
          {/each}
        </ol>
        <p class="note">{t('stats.body.note').replace('{n}', String(HEAT_DAYS[bucket]))}</p>
      {:else}
        <p class="note">{t('stats.body.empty')}</p>
      {/if}
    </section>

    <section data-testid="stats-areas">
      <h3>{t('stats.areas')}</h3>
      {#if lifeAreas.length}
        <ul class="areas">
          {#each lifeAreas as a (`${a.area}:${a.otherText ?? ''}`)}
            <li data-area={a.area} data-own={a.otherText}>
              <strong class="area-name">{a.otherText === undefined ? msg(`area.${a.area}`) : t('stats.areas.own').replace('{text}', a.otherText)}</strong>
              <span class="count">{t('stats.areas.row').replace('{n}', String(a.count)).replace('{share}', String(Math.round(a.share * 100)))}</span>
              <span class="valence" aria-label={t('stats.areas.mood')}>
                <span class="bar" style:inline-size="{Math.round(((a.valence + 1) / 2) * 100)}%"></span>
              </span>
              <span class="dim">{a.top.map((c) => `${msg(`concept.${c.conceptId}.label`)} ${c.count}`).join(', ')}</span>
            </li>
          {/each}
        </ul>
        <p class="note">{t('stats.areas.note').replace('{n}', String(HEAT_DAYS[bucket]))}</p>
      {:else}
        <p class="note">{t('stats.areas.empty')}</p>
      {/if}
    </section>

    <section>
      <h3>{t('stats.table')}</h3>
      {#if table.tags.length}
        <div class="scroll">
          <table data-testid="stats-table">
            <thead>
              <tr>
                <th scope="col"></th>
                {#each table.tags as tag (tag)}<th scope="col">{tag}</th>{/each}
              </tr>
            </thead>
            <tbody>
              {#each table.rows as r (r.conceptId)}
                <tr>
                  <th scope="row">{msg(`concept.${r.conceptId}.label`)}</th>
                  {#each r.cells as c (c.tag)}
                    <td>{c.count} {t('stats.of')} {r.total}</td>
                  {/each}
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        <p class="note">{t('stats.table.note')}</p>
      {:else}
        <p class="note">{t('stats.table.empty')}</p>
      {/if}
    </section>
  </div>
{/if}

<style>
  .stats {
    display: flex;
    flex-direction: column;
    gap: 1.2rem;
    max-width: 44rem;
  }
  @media (min-width: 1024px) {
    .stats {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      align-items: start;
      gap: 1.5rem 2rem;
      max-width: 72rem;
    }
    .stats > .range-seg,
    .stats > .notice {
      grid-column: 1 / -1;
    }
  }
  .invite {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.6rem;
    color: var(--text-dim);
  }
  .invite p {
    margin: 0;
  }
  .invite + section {
    margin-top: 1.2rem;
  }
  .range {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .figures.big {
    justify-content: center;
    margin: 0.7rem 0;
  }
  .places {
    margin: 0;
    padding-left: 1.2rem;
    font-size: var(--fs-meta);
  }
  .notice ul {
    margin: 0;
    padding-left: 1.1rem;
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .areas {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
  }
  .areas li {
    display: flex;
    flex-direction: column;
    gap: 0.15rem;
    font-size: var(--fs-meta);
  }
  .area-name {
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .valence {
    display: block;
    block-size: 0.35rem;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.14);
    overflow: hidden;
  }
  .bar {
    display: block;
    block-size: 100%;
    border-radius: inherit;
    background: var(--text);
  }
  .dim {
    color: var(--text-dim);
  }
  .figures {
    display: flex;
    gap: 0.3rem;
  }
  svg {
    width: 100%;
    height: auto;
    border-radius: var(--r-card);
    background: rgb(255 255 255 / 0.04);
  }
  svg text {
    font-size: var(--fs-label);
    fill: var(--text-dim);
  }
  .day-lines,
  .people-lines {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    max-width: 28rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .people-lines li {
    display: grid;
    grid-template-columns: 8rem 1fr;
    gap: 0.5rem;
    font-size: var(--fs-body);
  }
  .day-lines li {
    display: grid;
    grid-template-columns: 6.5rem 1fr 1.5rem;
    align-items: center;
    gap: 0.5rem;
    font-size: var(--fs-body);
  }
  .day-name {
    color: var(--text-dim);
  }
  .day-last {
    font-size: var(--fs-meta);
    font-weight: 600;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .grid {
    stroke: rgb(255 255 255 / 0.12);
    stroke-width: 1;
  }
  .trend {
    fill: none;
    stroke: var(--text);
    stroke-width: 2;
    stroke-linecap: round;
  }
  circle {
    fill: var(--ink-0);
    stroke: var(--text);
    stroke-width: 1.5;
  }
  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 0.3rem 0.9rem;
    margin: 0.5rem 0 0;
    padding: 0;
    list-style: none;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .legend i {
    display: inline-block;
    width: 0.7rem;
    height: 0.7rem;
    margin-right: 0.35rem;
    border-radius: 50%;
  }
  .bars {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .bars li {
    display: grid;
    grid-template-columns: 7rem 1fr 2rem;
    align-items: center;
    gap: 0.6rem;
  }
  .bar {
    height: 0.8rem;
    border-radius: 999px;
    background: rgb(255 255 255 / 0.07);
    overflow: hidden;
  }
  .bar i {
    display: block;
    height: 100%;
    border-radius: 999px;
  }
  .num {
    text-align: right;
    color: var(--text-dim);
  }
  .scroll {
    overflow-x: auto;
  }
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: var(--fs-meta);
    font-variant-numeric: tabular-nums;
  }
  th,
  td {
    padding: 0.45rem 0.6rem;
    text-align: left;
    white-space: nowrap;
    border-bottom: 1px solid rgb(255 255 255 / 0.1);
  }
  thead th {
    color: var(--text-dim);
    font-weight: 500;
  }
  .note {
    margin: 0.4rem 0 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
</style>
