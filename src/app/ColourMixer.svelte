<script lang="ts">
  import { oklabToSrgb, oklchToOklab, themeTone, toCss } from '../gfx/color';
  import { PAINTS, labHue, mixPaint, paintLab, toHex, type Paint } from '../gfx/paint';
  import { t, type MessageKey } from './i18n.svelte';
  import Sheet from './Sheet.svelte';
  import GlassBead from './GlassBead.svelte';

  interface Props {
    /** The profile's current hue: what the centre shows before the first drop. */
    hue: number;
    onconfirm: (hue: number) => void;
    oncancel: () => void;
  }
  let { hue, onconfirm, oncancel }: Props = $props();

  const tone = themeTone();
  let drops: Paint[] = $state([]);
  const mix = $derived(mixPaint(oklchToOklab(tone.l, tone.c, hue), drops));
  /** A grey or white mix has no hue to keep: the profile keeps the one it has. */
  const chosenHue = $derived(Math.hypot(mix[1], mix[2]) < 0.02 ? hue : labHue(mix));
  const css = $derived(toCss(oklabToSrgb(mix)));

  /** Ring slots, the first drop at the top, clockwise. */
  const place = (i: number): string => {
    const a = (i / PAINTS.length) * 2 * Math.PI - Math.PI / 2;
    return `--x:${(Math.cos(a) * 118).toFixed(1)}px;--y:${(Math.sin(a) * 118).toFixed(1)}px`;
  };
</script>

<Sheet label={t('mixer.title')} title={t('mixer.title')} onclose={oncancel}>
  <div class="body" data-testid="colour-mixer">
  <div class="mixer">
    {#each PAINTS as paint, i (paint)}
      <button
        type="button"
        class="paint"
        style={place(i)}
        style:--c={toCss(oklabToSrgb(paintLab(paint)))}
        aria-label={t(`mixer.${paint}` as MessageKey)}
        data-testid="paint-{paint}"
        onclick={() => drops.push(paint)}
      ></button>
    {/each}
    {#key drops.length}
      <button type="button" class="centre" style:--c={css} data-hex={toHex(mix)} data-testid="mixer-centre" aria-label={t('mixer.confirm')} onclick={() => onconfirm(chosenHue)}></button>
    {/key}
  </div>
  <div class="secondary">
    <button type="button" class="btn" disabled={drops.length === 0} data-testid="mixer-reset" onclick={() => (drops = [])}>{t('mixer.reset')}</button>
    <button type="button" class="btn" disabled={drops.length === 0} data-testid="mixer-undo" onclick={() => drops.pop()}>{t('mixer.undo')}</button>
  </div>
  <div class="hintrow">
    <p class="hint">{t('mixer.hint')}</p>
    <GlassBead label={t('mixer.confirm')} data-testid="mixer-confirm" onclick={() => onconfirm(chosenHue)}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.5l4 4 8-9" /></svg>
    </GlassBead>
  </div>
  </div>
</Sheet>

<style>
  .mixer {
    position: relative;
    width: 100%;
    max-width: 300px;
    aspect-ratio: 1;
    margin: var(--s-4) auto;
  }
  .paint,
  .centre {
    position: absolute;
    left: 50%;
    top: 50%;
    border-radius: 50%;
    border: 1px solid color-mix(in oklab, white 55%, transparent);
    background: radial-gradient(circle at 32% 28%, color-mix(in oklab, white 70%, var(--c)), var(--c) 62%);
    box-shadow: inset 0 -4px 8px color-mix(in oklab, black 18%, transparent), 0 2px 8px color-mix(in oklab, black 22%, transparent);
    cursor: pointer;
  }
  .paint {
    width: 44px;
    height: 44px;
    transform: translate(calc(-50% + var(--x)), calc(-50% + var(--y)));
    transition: transform 0.2s;
  }
  .paint:active {
    transform: translate(calc(-50% + var(--x) * 0.85), calc(-50% + var(--y) * 0.85)) scale(0.9);
  }
  .centre {
    width: 128px;
    height: 128px;
    transform: translate(-50%, -50%);
    animation: wobble 0.5s ease-out;
  }
  .body {
    container-type: inline-size;
    display: grid;
    grid-template-areas: 'wheel' 'secondary' 'hint';
    gap: var(--s-3);
  }
  .mixer {
    grid-area: wheel;
  }
  .secondary {
    grid-area: secondary;
    display: flex;
    justify-content: center;
    gap: var(--s-2);
  }
  .hintrow {
    grid-area: hint;
    display: flex;
    align-items: center;
    gap: var(--s-2);
  }
  .hintrow .hint {
    flex: 1;
    margin: 0;
  }
  @container (min-width: 560px) {
    .body {
      grid-template-areas: 'wheel secondary' 'hint hint';
      grid-template-columns: 1fr 1fr;
    }
    .secondary {
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }
  }
  @keyframes wobble {
    0% { transform: translate(-50%, -50%) scale(0.88, 1.1); }
    40% { transform: translate(-50%, -50%) scale(1.1, 0.92); }
    70% { transform: translate(-50%, -50%) scale(0.97, 1.03); }
    100% { transform: translate(-50%, -50%) scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .centre { animation: none; }
    .paint { transition: none; }
  }
</style>
