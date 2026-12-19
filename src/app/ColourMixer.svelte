<script lang="ts">
  import { ICON } from './icons';
  import { oklabToSrgb, oklchToOklab, themeTone, toCss } from '../gfx/color';
  import { PAINTS, labHue, mixPaint, paintLab, toHex, type Paint } from '../gfx/paint';
  import { t, type MessageKey } from './i18n.svelte';
  import Sheet from './Sheet.svelte';
  import GlassBead from './GlassBead.svelte';

  interface Props {
    /** The profile's current hue: what the centre shows before the first drop. */
    hue: number;
    paint?: import('../gfx/color').Lab;
    /** The kept hue and where the mix stood, so the caller can carry the colour back to its bead. */
    onconfirm: (hue: number, paint: import('../gfx/color').Lab, from: DOMRect) => void;
    oncancel: () => void;
  }
  let { hue, paint, onconfirm, oncancel }: Props = $props();

  const tone = themeTone();
  let drops: Paint[] = $state([]);
  const mix = $derived(mixPaint(paint ?? oklchToOklab(tone.l, tone.c, hue), drops));
  /** A grey or white mix has no hue to keep: the profile keeps the one it has. */
  const chosenHue = $derived(Math.hypot(mix[1], mix[2]) < 0.02 ? hue : labHue(mix));
  const css = $derived(toCss(oklabToSrgb(mix)));
  let centre: HTMLButtonElement | undefined = $state();

  const confirm = (): void => onconfirm(chosenHue, [...mix], centre!.getBoundingClientRect());

  /** Ring slots, the first drop at the top, clockwise, as a share of the wheel. */
  const place = (i: number): string => {
    const a = (i / PAINTS.length) * 2 * Math.PI - Math.PI / 2;
    return `--x:${(Math.cos(a) * 39).toFixed(2)}%;--y:${(Math.sin(a) * 39).toFixed(2)}%`;
  };
</script>

<Sheet label={t('mixer.title')} title={t('mixer.title')} onclose={oncancel}>
  <div class="body" data-testid="colour-mixer">
    <div class="mixer">
      {#each PAINTS as paint, i (paint)}
        <!-- The hit area never moves, so taps in quick succession all land; only the paint inside dips. -->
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
      <button type="button" class="centre" bind:this={centre} data-hex={toHex(mix)} data-testid="mixer-centre" aria-label={t('mixer.confirm')} onclick={confirm}>
        {#key drops.length}<span class="blob" style:--c={css}></span>{/key}
      </button>
    </div>
    <div class="side">
      <button type="button" class="btn" disabled={drops.length === 0} data-testid="mixer-reset" onclick={() => (drops = [])}>{t('mixer.reset')}</button>
      <button type="button" class="btn" disabled={drops.length === 0} data-testid="mixer-undo" onclick={() => drops.pop()}>{t('mixer.undo')}</button>
      <GlassBead label={t('mixer.confirm')} data-testid="mixer-confirm" onclick={confirm}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.check} /></svg>
      </GlassBead>
    </div>
    <p class="hint">{t('mixer.hint')}</p>
  </div>
</Sheet>

<style>
  /* The paints on the left, the buttons in a column on the right, at every width. */
  .body {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: var(--s-3);
    margin-top: var(--s-3);
  }
  .hint {
    grid-column: 1 / -1;
    margin: 0;
  }
  .mixer {
    position: relative;
    width: 100%;
    max-width: 260px;
    aspect-ratio: 1;
    justify-self: center;
  }
  .side {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: var(--s-2);
  }
  .side :global(.bead) {
    align-self: center;
  }
  .paint,
  .centre {
    position: absolute;
    border: 0;
    padding: 0;
    background: none;
    cursor: pointer;
    touch-action: manipulation;
    -webkit-tap-highlight-color: transparent;
  }
  .paint {
    width: 44px;
    height: 44px;
    left: calc(50% + var(--x));
    top: calc(50% + var(--y));
    transform: translate(-50%, -50%);
  }
  .paint::before,
  .blob {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: 50%;
    border: 1px solid color-mix(in oklab, white 55%, transparent);
    background: radial-gradient(circle at 32% 28%, color-mix(in oklab, white 70%, var(--c)), var(--c) 62%);
    box-shadow: inset 0 -4px 8px color-mix(in oklab, black 18%, transparent), 0 2px 8px color-mix(in oklab, black 22%, transparent);
  }
  .paint::before {
    transition: transform 0.15s;
  }
  .paint:active::before {
    transform: scale(0.86);
  }
  .centre {
    width: 38%;
    aspect-ratio: 1;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
  }
  .blob {
    animation: wobble 0.5s ease-out;
  }
  @keyframes wobble {
    0% { transform: scale(0.88, 1.1); }
    40% { transform: scale(1.1, 0.92); }
    70% { transform: scale(0.97, 1.03); }
    100% { transform: scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .blob { animation: none; }
    .paint::before { transition: none; }
  }
</style>
