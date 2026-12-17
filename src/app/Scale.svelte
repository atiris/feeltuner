<script lang="ts">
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
    /** The value as the reader should hear it; the number by default. */
    format?: (v: number) => string;
    scale?: string;
    /** Show the step numbers under the dots. */
    marks?: boolean;
    /** The name is shown by the surrounding row; only the slider carries it. */
    bare?: boolean;
  }
  let { value = $bindable(), label, hint, min = 1, max = 5, step = 1, unset = 0, ends, format = String, scale, marks = false, bare = false }: Props = $props();

  const THUMB = 28;
  const count = $derived(Math.round((max - min) / step));
  const dots = $derived(count <= 12 ? Array.from({ length: count + 1 }, (_, i) => i / count) : []);
  const isSet = $derived(value !== unset);
  const frac = $derived(isSet ? (value - min) / (max - min) : 0);
  const at = (f: number): string => `calc(${THUMB / 2}px + ${f} * (100% - ${THUMB}px))`;

  let track: HTMLElement | undefined = $state();
  let down: { moved: boolean; was: number } | undefined;

  function snap(clientX: number): number {
    const r = track!.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (clientX - r.left - THUMB / 2) / (r.width - THUMB)));
    return min + Math.round((f * (max - min)) / step) * step;
  }

  function onpointerdown(e: PointerEvent): void {
    track?.setPointerCapture(e.pointerId);
    down = { moved: false, was: value };
    value = snap(e.clientX);
  }
  function onpointermove(e: PointerEvent): void {
    if (!down) return;
    const next = snap(e.clientX);
    if (next !== value) {
      down.moved = true;
      value = next;
    }
  }
  function onpointerup(): void {
    // A tap on the step that was already picked clears it; only a scale with dots does that.
    if (down && !down.moved && dots.length && down.was === value) value = unset;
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
      Delete: unset,
      Backspace: unset,
    };
    const next = keys[e.key];
    if (next === undefined) return;
    e.preventDefault();
    value = next;
  }
</script>

<div class="scale" data-scale={scale}>
  <div class="head">
    {#if !bare}<span class="name">{label}</span>{/if}
    <span class="value">{isSet ? format(value) : '-'}</span>
  </div>
  {#if hint}<span class="hint">{hint}</span>{/if}
  <div
    class="track"
    role="slider"
    tabindex="0"
    aria-label={label}
    aria-valuemin={min}
    aria-valuemax={max}
    aria-valuenow={isSet ? value : undefined}
    aria-valuetext={isSet ? format(value) : '-'}
    bind:this={track}
    {onpointerdown}
    {onpointermove}
    {onpointerup}
    onpointercancel={() => (down = undefined)}
    {onkeydown}
  >
    <span class="groove"></span>
    {#if isSet}<span class="fill" style:width="calc({frac} * (100% - {THUMB}px))"></span>{/if}
    {#each dots as f (f)}
      <span class="dot" class:covered={isSet && f <= frac} style:left={at(f)}></span>
    {/each}
    {#if isSet}<span class="thumb" style:left={at(frac)}></span>{/if}
  </div>
  {#if marks}
    <div class="marks" aria-hidden="true">
      {#each dots as f, i (f)}<span style:left={at(f)}>{min + i * step}</span>{/each}
    </div>
  {/if}
  {#if ends}
    <div class="ends"><span>{ends[0]}</span><span>{ends[1]}</span></div>
  {/if}
</div>

<style>
  .scale {
    width: 100%;
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }
  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: var(--s-3);
  }
  .name {
    font-size: var(--fs-body);
    font-weight: 600;
  }
  .value {
    width: 3.5rem;
    text-align: right;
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
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .marks {
    position: relative;
    height: 1.1rem;
    font-size: var(--fs-meta);
    font-variant-numeric: tabular-nums;
    color: var(--text-dim);
  }
  .marks span {
    position: absolute;
    transform: translateX(-50%);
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
    left: 14px;
    right: 14px;
    background: rgb(255 255 255 / 0.16);
  }
  .fill {
    left: 14px;
    background: var(--glass-strong);
  }
  .dot {
    position: absolute;
    top: 50%;
    width: 6px;
    height: 6px;
    margin: -3px 0 0 -3px;
    border-radius: 50%;
    background: rgb(255 255 255 / 0.5);
  }
  .dot.covered {
    background: oklch(0.22 0.045 280 / 0.35);
  }
  .thumb {
    position: absolute;
    top: 50%;
    width: 28px;
    height: 28px;
    margin: -14px 0 0 -14px;
    border-radius: 50%;
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.9) 0 6%, transparent 24%),
      var(--glass-strong);
    box-shadow: 0 3px 8px rgb(0 0 0 / 0.28);
    transition: box-shadow var(--dur-fast) var(--ease-out);
  }
  .track:active .thumb {
    box-shadow:
      0 0 0 6px rgb(255 255 255 / 0.25),
      0 3px 8px rgb(0 0 0 / 0.28);
  }
  .track:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
    border-radius: 14px;
  }
  .ends {
    display: flex;
    justify-content: space-between;
    font-size: var(--fs-label);
    color: var(--text-dim);
  }
</style>
