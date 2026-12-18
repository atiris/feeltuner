<script lang="ts">
  import { unpour, type DropRef } from '../domain/composer';
  import { blendCard } from '../domain/sandbox';
  import { oklabToSrgb, toCss } from '../gfx/color';
  import type { Rect } from './composer-math';
  import { composer, dropLab } from './composer-state.svelte';
  import { dotSize } from './drop-style';
  import { t, type MessageKey } from './i18n.svelte';

  interface Props {
    /** The strip across the top of the composer. */
    at: Rect;
    nameOf: (ref: DropRef) => string;
  }
  let { at, nameOf }: Props = $props();

  const drops = $derived(
    composer.poured.map((p) => ({
      ...p,
      key: `${p.ref.kind}:${p.ref.id}`,
      css: toCss(oklabToSrgb(dropLab(p.ref))),
      size: dotSize(p.intensity, 22, 40),
    })),
  );
  const blend = $derived(
    blendCard(composer.poured.flatMap((p) => (p.ref.kind === 'concept' ? [p.ref.id] : []))).curated[0] ?? null,
  );
  /** Between the drops their colours run into each other, mixed in OKLab. */
  const pool = $derived(
    drops.length > 1 ? `linear-gradient(in oklab to right, ${drops.map((d) => d.css).join(', ')})` : 'none',
  );

  function take(ref: DropRef): void {
    composer.poured = unpour(composer.poured, ref);
  }
</script>

{#if drops.length}
  <div
    class="mixer"
    role="group"
    aria-label={t('composer.poured')}
    data-role="mixer"
    style:--l="{at.left}px"
    style:--t="{at.top}px"
    style:--w="{at.right - at.left}px"
    style:--h="{at.bottom - at.top}px"
  >
    <div class="drops" style:--pool={pool}>
      {#each drops as d (d.key)}
        <button
          type="button"
          class="drop"
          data-role="mixed"
          data-drop={d.key}
          data-rim={d.size / 2}
          aria-label={t('composer.mixer.take')
            .replace('{name}', nameOf(d.ref))
            .replace('{n}', String(d.intensity))}
          style:--c={d.css}
          style:--s="{d.size}px"
          onclick={() => take(d.ref)}
        ></button>
      {/each}
    </div>
    {#if blend}<p class="blend" data-role="mixer-blend">{t(`blend.${blend.id}.name` as MessageKey)}</p>{/if}
  </div>
{/if}

<style>
  .mixer {
    position: absolute;
    left: var(--l);
    top: var(--t);
    width: var(--w);
    height: var(--h);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    touch-action: auto;
  }
  .drops {
    position: relative;
    display: flex;
    align-items: center;
  }
  /* The mixed water under the drops: their colours meet between them. */
  .drops::before {
    content: '';
    position: absolute;
    inset: 12px 14px;
    border-radius: 999px;
    background: var(--pool);
    filter: blur(5px);
    opacity: 0.85;
  }
  /* A 44 px target; neighbours overlap a little so the drops touch like one pour. */
  .drop {
    position: relative;
    width: 44px;
    height: 44px;
    margin-inline: -5px;
    padding: 0;
    border: 0;
    background: transparent;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .drop::before {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: var(--s);
    height: var(--s);
    border-radius: 50%;
    transform: translate(-50%, -50%);
    background:
      var(--reflection),
      radial-gradient(circle at 34% 28%, rgb(var(--glint) / 0.5) 0 10%, transparent 30%),
      var(--c);
    box-shadow: inset 0 -2px 4px rgb(var(--shade) / 0.25);
    transition:
      width var(--dur-base) var(--ease-spring),
      height var(--dur-base) var(--ease-spring);
  }
  .drop:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: -2px;
    border-radius: 50%;
  }
  .blend {
    margin: 0;
    font-size: 0.8rem;
    font-weight: 600;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    text-shadow: 0 0 4px var(--bg);
  }
  @media (prefers-reduced-motion: reduce) {
    .drop::before {
      transition: none;
    }
  }
</style>
