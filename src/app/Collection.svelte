<script lang="ts">
  import { featureOn } from './profile-state.svelte';
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listEntries } from '../data/entries';
  import { districtFamily } from '../domain/districts';
  import { model } from '../domain/model';
  import { rewards, type DayReward, type Rewards } from '../domain/rewards';
  import DayDrop from './DayDrop.svelte';
  import { dotSize } from './drop-style';
  import DropDot from './DropDot.svelte';
  import { currentLang, t, type MessageKey } from './i18n.svelte';
import { conceptLabel } from './concept-label';
  import { journalHref } from './routes';
  import { activeId, isGuest } from './session.svelte';

  const msg = (key: string): string => t(key as MessageKey);

  let got = $state<Rewards | null>(null);
  let picked = $state<DayReward | null>(null);
  /** Bumps on every tap, so the same drop wobbles again. */
  let pokes = $state(0);

  onMount(() => {
    void (async () => {
      try {
        got = rewards(await listEntries(await getDb(), activeId()));
      } catch {
        got = { days: [], blends: [] };
      }
    })();
  });

  const date = (key: string): string =>
    new Date(`${key}T12:00`).toLocaleDateString(currentLang(), { day: 'numeric', month: 'long', year: 'numeric' });

  /** A heavier day is a bigger drop. */
  const size = (d: DayReward): number => dotSize(d.tint.reduce((s, x) => s + x.weight, 0) / 2, 30, 52);

  const lights = $derived.by(() => {
    const counts = new Map<string, number>();
    for (const d of got?.days ?? []) if (d.district) counts.set(d.district, (counts.get(d.district) ?? 0) + 1);
    return model.districts.filter((d) => counts.has(d.id)).map((d) => ({ id: d.id, n: counts.get(d.id)! }));
  });

  function poke(d: DayReward): void {
    picked = d;
    pokes += 1;
    navigator.vibrate?.(8);
  }
</script>

<div class="collection" data-testid="collection">
  <p class="intro">{t(featureOn('faces') ? 'collection.intro.kid' : 'collection.intro')}</p>
  {#if isGuest()}<p class="demo">{t('collection.demo')}</p>{/if}

  {#if got}
    <section aria-labelledby="shelf-title">
      <h3 id="shelf-title" class="group-label">{t(featureOn('faces') ? 'collection.stickers' : 'collection.drops')}</h3>
      {#if got.days.length}
        <ul class="shelf" data-testid="shelf">
          {#each got.days as d (d.key)}
            <li>
              <button
                type="button"
                class="day"
                data-day={d.key}
                aria-label={date(d.key)}
                aria-pressed={picked?.key === d.key}
                onclick={() => poke(d)}
              >
                {#key picked?.key === d.key ? pokes : 0}
                  <span class="jelly" class:poked={picked?.key === d.key}>
                    <DayDrop day={d} size={size(d)} sticker={featureOn('faces')} />
                  </span>
                {/key}
              </button>
            </li>
          {/each}
        </ul>
        <p class="caption" aria-live="polite">
          {#if picked}
            <strong>{date(picked.key)}</strong>:
            {picked.tint
              .slice(0, 3)
              .map((x) => conceptLabel(x.conceptId))
              .join(', ')}
          {:else}
            {t(featureOn('faces') ? 'collection.touch.kid' : 'collection.touch')}
          {/if}
        </p>
      {:else}
        <p class="empty">{t(featureOn('faces') ? 'collection.empty.kid' : 'collection.empty')}</p>
      {/if}
    </section>

    {#if !featureOn('gentle')}
      <section aria-labelledby="blends-title">
        <h3 id="blends-title" class="group-label">{t('collection.blends')}</h3>
        {#if got.blends.length}
          <ul class="cards glass-card">
            {#each got.blends as b (b.blendId)}
              {@const pair = model.blends.find((x) => x.id === b.blendId)?.pair ?? []}
              <li class="card">
                <span class="well"><DropDot concepts={[...pair]} size={40} /></span>
                <div>
                  <strong>{msg(`blend.${b.blendId}.name`)}</strong>
                  <p>{msg(`blend.${b.blendId}.meaning`)}</p>
                  <small>{t('collection.found').replace('{date}', date(b.key))}</small>
                </div>
              </li>
            {/each}
          </ul>
        {:else}
          <p class="empty">{t('collection.blends.empty')}</p>
        {/if}
      </section>

      {#if lights.length}
        <section aria-labelledby="lights-title">
          <h3 id="lights-title" class="group-label">{t('collection.lights')}</h3>
          <p class="hint">{t('collection.lights.hint')}</p>
          <ul class="lights">
            {#each lights as l (l.id)}
              <li style:--lit="var(--c-{districtFamily(l.id)})">
                <span class="name">{msg(`district.${l.id}.name`)}</span>
                <span class="windows" aria-hidden="true">
                  {#each { length: Math.min(l.n, 24) }, i (i)}<i></i>{/each}
                </span>
                <span class="count">{t('collection.lights.count').replace('{n}', String(l.n))}</span>
              </li>
            {/each}
          </ul>
          <p><a class="btn" href={journalHref('city')}>{t('collection.lights.open')}</a></p>
        </section>
      {/if}
    {/if}
  {/if}
</div>

<style>
  .collection {
    display: grid;
    gap: 1.4rem;
  }
  .intro,
  .demo,
  .hint,
  .empty,
  .caption {
    margin: 0;
    color: var(--text-dim);
  }
  .demo,
  .empty,
  .caption {
    font-size: var(--fs-meta);
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }
  /* The shelf: drops resting on a glass ledge, wrapping onto new ledges. */
  .shelf {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-end;
    /* Rows exactly one ledge tall, so every row of drops sits on its line. */
    gap: 0 0.2rem;
    padding: 0.6rem;
    border-radius: var(--r-card);
    background:
      repeating-linear-gradient(
        to bottom,
        transparent 0 calc(3.6rem - 3px),
        rgb(var(--glint) / 0.16) calc(3.6rem - 3px) 3.6rem
      ),
      rgb(var(--glint) / 0.08);
    background-origin: content-box;
    background-repeat: no-repeat;
    border: 1px solid var(--card-line);
    box-shadow: 0 6px 18px rgb(var(--shade) / 0.16);
  }
  .day {
    display: grid;
    place-items: end center;
    min-width: 2.75rem;
    height: 3.6rem;
    padding: 0 0 3px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .day[aria-pressed='true'] {
    background: var(--solid-fill);
  }
  .jelly {
    display: inline-grid;
    transform-origin: 50% 100%;
  }
  @media (prefers-reduced-motion: no-preference) {
    .jelly.poked {
      animation: jiggle 700ms var(--ease-spring);
    }
    @keyframes jiggle {
      0% {
        transform: scale(1.25, 0.75);
      }
      35% {
        transform: scale(0.85, 1.2) translateY(-6px);
      }
      65% {
        transform: scale(1.08, 0.94);
      }
      100% {
        transform: none;
      }
    }
  }
  .caption {
    margin-top: 0.6rem;
    min-height: 1.5em;
  }
  .caption strong {
    color: var(--text);
    font-weight: 600;
  }
  .cards {
    padding: 0 var(--s-4);
  }
  .card {
    display: flex;
    gap: var(--s-3);
    align-items: center;
    min-height: 68px;
    padding: var(--s-2) 0;
  }
  .card + .card {
    border-top: 1px solid var(--hairline);
  }
  .well {
    flex: none;
    display: grid;
    place-items: center;
    width: 52px;
    height: 52px;
  }
  .card strong {
    font-size: var(--fs-row);
    font-weight: 600;
  }
  .card p {
    margin: 0.1rem 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .card small {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .hint {
    margin-bottom: 0.6rem;
    font-size: var(--fs-meta);
  }
  .lights {
    display: grid;
    gap: 0.5rem;
  }
  .lights li {
    display: grid;
    grid-template-columns: 8rem 1fr auto;
    align-items: center;
    gap: 0.6rem;
  }
  .windows {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;
  }
  .windows i {
    width: 9px;
    height: 12px;
    border-radius: 2px;
    background: color-mix(in oklab, var(--lit) 70%, white);
    box-shadow: 0 0 8px -1px var(--lit);
  }
  .count {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
</style>
