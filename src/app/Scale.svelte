<script lang="ts">
  import { t } from './i18n.svelte';

  /**
   * The value track (`.specify/design-rules.md`, Value track): one groove, one thumb for a
   * slider (fine steps) and a scale (a few steps, dots). Drag or tap; a second tap on the
   * picked step, or Delete, clears; nothing in the row changes size.
   */
  interface Props {
    value: number;
    label: string;
    hint?: string;
    min?: number;
    max?: number;
    step?: number;
    /** The value that means "not set". */
    unset?: number;
    /** Text under the first and the last step. */
    ends?: [string, string];
    /** The word for "not set" in the header; `scale.unset` by default. */
    unsetText?: string;
    /** The value as the reader should hear it; the number by default. */
    format?: (v: number) => string;
    scale?: string;
    /** One word per step, first to last: the header reads "Title · word · n/N" (design-rules.md). */
    levels?: string[];
    /** The name is shown by the surrounding row; only the slider carries it. */
    bare?: boolean;
    /** False for a value that always has one (a volume, a tuning knob): nothing clears it. */
    optional?: boolean;
    /** Called once a drag, tap or key has settled on a new value. */
    oncommit?: (v: number) => void;
  }
  let {
    value = $bindable(),
    label,
    hint,
    min = 1,
    max = 5,
    step = 1,
    unset = 0,
    ends,
    unsetText,
    format = String,
    scale,
    levels,
    bare = false,
    optional = true,
    oncommit,
  }: Props = $props();

  const THUMB = 28;
  /** Room beyond the thumb for its press halo (6 px) and shadow, so no parent clips them. */
  const HALO = 8;
  const INSET = THUMB / 2 + HALO;
  /** A press that travels less than this is a tap. */
  const SLOP = 6;
  const count = $derived(Math.round((max - min) / step));
  const dots = $derived(count <= 12 ? Array.from({ length: count + 1 }, (_, i) => i / count) : []);
  const decimals = $derived((String(step).split('.')[1] ?? '').length);
  const isSet = $derived(!optional || value !== unset);
  const frac = $derived(isSet ? (value - min) / (max - min) : 0);
  /** The value as words: the level word, else the formatted value, else the unset word. */
  const word = $derived(
    !isSet ? (unsetText ?? t('scale.unset')) : levels ? (levels[Math.round((value - min) / step)] ?? '') : format(value),
  );
  /** "Title · word · 3/5": the step count shows only for a scale with level words. */
  const valueText = $derived(isSet && levels ? `${word} · ${Math.round((value - min) / step) + 1}/${count + 1}` : word);
  const endTexts = $derived<[string, string]>(
    ends ?? (levels ? [levels[0] ?? '', levels[levels.length - 1] ?? ''] : [format(min), format(max)]),
  );
  const at = (f: number): string => `calc(${INSET}px + ${f} * (100% - ${2 * INSET}px))`;

  let track: HTMLElement | undefined = $state();
  let down: { x: number; moved: boolean; was: number; thumb: boolean } | undefined;

  function snap(clientX: number): number {
    const r = track!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left - INSET) / (r.width - 2 * INSET)));
    return Number((min + Math.round((f * (max - min)) / step) * step).toFixed(decimals));
  }

  function onpointerdown(e: PointerEvent): void {
    if (e.button !== 0) return;
    track?.setPointerCapture(e.pointerId);
    const r = track!.getBoundingClientRect();
    const thumbX = r.left + INSET + frac * (r.width - 2 * INSET);
    down = { x: e.clientX, moved: false, was: value, thumb: isSet && Math.abs(e.clientX - thumbX) <= THUMB / 2 };
    value = snap(e.clientX);
  }
  function onpointermove(e: PointerEvent): void {
    if (!down) return;
    // Travel, not a changed value, makes a drag: a drag that stays on the picked step (at
    // the minimum, pushed further left) must not read as the tap that clears it.
    if (Math.abs(e.clientX - down.x) > SLOP) down.moved = true;
    value = snap(e.clientX);
  }
  function onpointerup(): void {
    if (!down) return;
    // A tap on the step that was already picked clears it: on a scale the picked dot, on a slider its thumb.
    if (optional && !down.moved && (dots.length ? down.was === value : down.thumb)) value = unset;
    if (value !== down.was) oncommit?.(value);
    down = undefined;
  }

  function onkeydown(e: KeyboardEvent): void {
    const clamp = (v: number): number => Math.min(max, Math.max(min, v));
    const from = isSet ? value : min - step;
    const keys: Record<string, number | undefined> = {
      ArrowRight: clamp(from + step),
      ArrowUp: clamp(from + step),
      ArrowLeft: clamp(isSet ? from - step : min),
      ArrowDown: clamp(isSet ? from - step : min),
      PageUp: clamp(from + step * 2),
      PageDown: clamp(isSet ? from - step * 2 : min),
      Home: min,
      End: max,
      Delete: optional ? unset : undefined,
      Backspace: optional ? unset : undefined,
    };
    const next = keys[e.key];
    if (next === undefined) return;
    e.preventDefault();
    if (next === value) return;
    value = Number(next.toFixed(decimals));
    oncommit?.(value);
  }
</script>

<div class="scale" data-scale={scale}>
  {#if !bare}
    <div class="head"><span class="name">{label}</span><span class="value">{' · ' + valueText}</span></div>
  {/if}
  {#if hint}<span class="hint">{hint}</span>{/if}
  <div
    class="track"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={isSet ? value : undefined}
    aria-valuetext={valueText}
    bind:this={track}
    {onpointerdown}
    {onpointermove}
    {onpointerup}
    onpointercancel={() => (down = undefined)}
    {onkeydown}
  >
    <span class="groove"></span>
    {#if isSet}<span class="fill" style:width="calc({frac} * (100% - {2 * INSET}px))"></span>{/if}
    {#each dots as f (f)}
      <span class="dot" class:covered={isSet && f <= frac} style:left={at(f)}></span>
    {/each}
    {#if isSet}<span class="thumb" style:left={at(frac)}></span>{/if}
  </div>
  <div class="ends"><span>{endTexts[0]}</span><span>{endTexts[1]}</span></div>
</div>

<style>
  .scale {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  /* "Title · word · 3/5": the title leads, the rest is muted. */
  .head {
    font-size: var(--fs-body);
  }
  .name {
    font-weight: 600;
  }
  .value {
    font-size: var(--fs-meta);
    font-variant-numeric: tabular-nums;
    color: var(--text-dim);
  }
  .hint {
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .track {
    position: relative;
    height: var(--tap);
    touch-action: pan-y;
    /* A drag must never select text: the next press inside that selection starts a native
       drag and the browser cancels the pointer, so the slider sticks. */
    user-select: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .groove,
  .fill {
    position: absolute;
    top: 50%;
    height: 6px;
    margin-top: -3px;
    border-radius: 3px;
  }
  .groove {
    left: 22px;
    right: 22px;
    background: var(--track);
  }
  .fill {
    left: 22px;
    background: var(--solid-fill);
  }
  .dot {
    position: absolute;
    top: 50%;
    width: 6px;
    height: 6px;
    margin: -3px 0 0 -3px;
    border-radius: 50%;
    background: var(--glass-line-hover);
  }
  .dot.covered {
    background: color-mix(in oklab, var(--solid-ink) 35%, transparent);
  }
  .thumb {
    position: absolute;
    top: 50%;
    width: 28px;
    height: 28px;
    margin: -14px 0 0 -14px;
    border-radius: 50%;
    background:
      radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.9) 0 6%, transparent 24%),
      var(--solid-fill);
    box-shadow: 0 3px 8px rgb(var(--shade) / 0.28);
    transition: box-shadow var(--dur-fast) var(--ease-out);
    /* A drag that starts on the thumb is never taken for a scroll (the groove keeps pan-y,
       so a vertical swipe across the row still scrolls the sheet). */
    touch-action: none;
  }
  /* The thumb's grip is the full row height and as wide, the halo's room included. */
  .thumb::before {
    content: '';
    position: absolute;
    inset: -10px;
  }
  .track:active .thumb {
    box-shadow:
      0 0 0 6px var(--track),
      0 3px 8px rgb(var(--shade) / 0.28);
  }
  .track:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
    border-radius: 14px;
  }
  .ends {
    display: flex;
    justify-content: space-between;
    padding-inline: 8px;
    font-size: var(--fs-label);
    color: var(--text-dim);
  }
</style>
