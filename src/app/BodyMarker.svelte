<script module lang="ts">
  import type { BodyMark, BodyRegion } from '../domain/body';
  import { conceptColor, model } from '../domain/model';

  /** What the figure lights: a spot value, or a whole region (all its spots; `whole` the figure's halo). */
  export interface FigureMark {
    spot?: string;
    region?: BodyRegion;
    /** The first feeling's hue; null glows in the figure's own light. */
    hue: number | null;
    /** 0..1, how full the glow looks. */
    amount?: number;
  }

  /** How full a mark of this strength (1..5) looks. */
  export const markAmount = (strength: number): number => 0.4 + 0.12 * strength;

  /** Liquid fill in the feeling's hue; `amount` 0..1 sets how full it looks. */
  export const regionFill = (hue: number, amount = 1): string =>
    `oklch(0.74 ${(0.06 + 0.08 * amount).toFixed(3)} ${Math.round(hue)} / ${(0.25 + 0.6 * amount).toFixed(2)})`;

  const conceptHue = (id: string): number | null => {
    const c = model.concepts.find((k) => k.id === id);
    return c ? conceptColor(model, c).h : null;
  };

  /** Body marks as the figure lights them: in the mark's feeling's hue, else `hue` (the record's first feeling). */
  export const figureMarks = (marks: readonly BodyMark[], hue: number | null = null): FigureMark[] =>
    marks.map((m) => ({
      ...(m.spot ? { spot: m.spot } : { region: m.region }),
      hue: m.conceptIds[0] ? conceptHue(m.conceptIds[0]) : hue,
      amount: markAmount(m.strength),
    }));
</script>

<script lang="ts">
  import { fade } from 'svelte/transition';
  import { BODY_VIEWS, regionSpots, spotsOf, type BodyView } from '../domain/body-spots';
  import { ART, FIGURE_X, OUTLINE, SHAPE_BY_ID, SHOES, SPOT_SHAPES, TROUSERS, VIEW_H, VIEW_W, type SpotShape } from './body-spots-geometry';

  /**
   * The owner's double figure (`ideas/body-marker`): the person from behind with the right
   * hand raised, and from the front. A mouse lights the place under it (two near their
   * border) with a soft edge; a tap picks it, a tap on a border picks both. One component
   * for the body page, the feeling record, the journal and stats (`readonly`).
   */
  interface Props {
    marks: readonly FigureMark[];
    /** The spot value being edited; it glows, revealed from the tap. */
    active?: string;
    /** The accessible name of a spot id; needed unless `readonly`. */
    label?: (id: string) => string;
    onpick?: (spot: string) => void;
    /** Only shows the marks: no hover, no tap. */
    readonly?: boolean;
  }
  let { marks, active, label = (id) => id, onpick, readonly = false }: Props = $props();

  const uid = $props.id();
  const RAYS = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)] as const);
  const reduced = (): boolean => matchMedia('(prefers-reduced-motion: reduce)').matches;

  let svg: SVGSVGElement | undefined = $state();
  /** Per spot id the border band, in figure units, scaled to the place's size as in the prototype. */
  const bands = new Map<string, number>();
  $effect(() => {
    if (!svg || readonly) return;
    for (const el of svg.querySelectorAll<SVGPathElement>('.part')) {
      const { width, height } = el.getBBox();
      bands.set(el.dataset.spot!, Math.max(7, Math.min(20, 0.19 * Math.sqrt(width * height))));
    }
  });

  /** The place within the band of the pointer next to `part`: rays that leave the body stop there. */
  function neighbour(part: SVGElement, x: number, y: number): string | undefined {
    const limit = bands.get(part.dataset.spot!);
    if (!svg || !limit) return undefined;
    const scale = svg.getScreenCTM()?.a ?? 1;
    let blocked = 0;
    for (let r = 2; r < limit + 2; r += 2) {
      const radius = Math.min(r, limit);
      for (let i = 0; i < RAYS.length; i++) {
        if (blocked & (1 << i)) continue;
        const [dx, dy] = RAYS[i]!;
        const hit = document.elementFromPoint(x + radius * scale * dx, y + radius * scale * dy);
        if (hit === part) continue;
        const id = hit instanceof SVGElement && hit.parentNode === part.parentNode ? hit.dataset.spot : undefined;
        const band = id ? bands.get(id) : undefined;
        if (id && band && radius <= band + 1) return id;
        blocked |= 1 << i;
      }
    }
    return undefined;
  }

  const shapes = (ids: readonly string[]): SpotShape[] =>
    ids.flatMap((id) => {
      const s = SHAPE_BY_ID.get(id);
      return s ? [s] : [];
    });

  /** The places under the mouse, edge-lit; none on touch. */
  let preview = $state<{ key: string; view: BodyView; shapes: SpotShape[] } | null>(null);
  let frame = 0;
  function clearPreview(): void {
    cancelAnimationFrame(frame);
    preview = null;
  }
  function hover(e: PointerEvent): void {
    const part = e.target instanceof SVGElement && e.target.classList.contains('part') ? e.target : undefined;
    if (e.pointerType === 'touch' || !part) return clearPreview();
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      const ids = [part.dataset.spot!, neighbour(part, e.clientX, e.clientY)].filter((id): id is string => !!id);
      const key = ids.join('+');
      if (preview?.key === key) return;
      const lit = shapes(ids);
      preview = { key, view: lit[0]!.view, shapes: lit };
    });
  }

  /** The tap the active spot's glow spreads from, in figure units. */
  let reveal = $state<{ spot: string; x: number; y: number; n: number } | null>(null);
  let reveals = 0;

  function click(e: MouseEvent): void {
    const part = e.currentTarget as SVGElement;
    const id = part.dataset.spot!;
    const other = neighbour(part, e.clientX, e.clientY);
    const spot = other ? `${id}+${other}` : id;
    clearPreview();
    const ctm = (part.parentNode as SVGGElement).getScreenCTM();
    if (ctm && !reduced()) {
      const { x, y } = new DOMPoint(e.clientX, e.clientY).matrixTransform(ctm.inverse());
      const n = ++reveals;
      reveal = { spot, x, y, n };
      setTimeout(() => {
        if (reveal?.n === n) reveal = null;
      }, 500);
    }
    onpick?.(spot);
  }

  const litOf = (m: FigureMark): SpotShape[] => shapes(m.spot ? spotsOf(m.spot) : m.region ? regionSpots(m.region) : []);
  const colourOf = (m: FigureMark): string =>
    m.hue === null
      ? `color-mix(in oklab, var(--focus), rgb(var(--glint)) 45%)`
      : regionFill(m.hue, m.amount ?? 0.85);
  const whole = $derived(marks.some((m) => !m.spot && m.region === 'whole'));
  const pressed = $derived(new Set(marks.flatMap((m) => litOf(m).map((s) => s.id))));
  const activeShapes = $derived(shapes(spotsOf(active)));
  const begin = (el: SVGAnimateElement): void => el.beginElement();
</script>

<svg
  bind:this={svg}
  class:readonly
  viewBox="0 0 {VIEW_W} {VIEW_H}"
  role={readonly ? undefined : 'group'}
  aria-hidden={readonly ? 'true' : undefined}
  onpointermove={readonly ? undefined : hover}
  onpointerleave={clearPreview}
  onpointercancel={clearPreview}
>
  <defs>
    <linearGradient id="{uid}-skin" x2="0.22" y2="1">
      <stop stop-color="#e1faff" />
      <stop offset="0.44" stop-color="#adcce9" />
      <stop offset="1" stop-color="#999fda" />
    </linearGradient>
    <linearGradient id="{uid}-active" gradientUnits="userSpaceOnUse" x2="0" y2="714">
      <stop class="light-top" />
      <stop class="light-bottom" offset="1" />
    </linearGradient>
    <linearGradient id="{uid}-top" x2="0.3" y2="1">
      <stop stop-color="#98aff6" />
      <stop offset="1" stop-color="#5369b9" />
    </linearGradient>
    <linearGradient id="{uid}-pants" x2="0" y2="1">
      <stop stop-color="#465a92" />
      <stop offset="1" stop-color="#303e72" />
    </linearGradient>
    <linearGradient id="{uid}-hair" x2="0.28" y2="1">
      <stop stop-color="#6478a6" />
      <stop offset="1" stop-color="#303a61" />
    </linearGradient>
    <!-- One edge over the joined places, so no seam shows between two of them. -->
    <filter id="{uid}-edge" x="-20%" y="-20%" width="140%" height="140%" color-interpolation-filters="sRGB">
      <feMorphology in="SourceAlpha" operator="erode" radius="2.4" result="inside" />
      <feComposite in="SourceAlpha" in2="inside" operator="out" result="ring" />
      <feGaussianBlur in="ring" stdDeviation="0.65" result="soft" />
      <feFlood class="edge-light" result="light" />
      <feComposite in="light" in2="soft" operator="in" result="outline" />
      <feComponentTransfer in="SourceGraphic"><feFuncA type="linear" slope="0.31" /></feComponentTransfer>
      <feMerge><feMergeNode /><feMergeNode in="outline" /></feMerge>
    </filter>
    {#each BODY_VIEWS as v (v)}
      <clipPath id="{uid}-{v}">
        {#each OUTLINE[v] as h (h.k)}<path transform="scale({h.k} 1)" d="{h.d}Z" />{/each}
      </clipPath>
    {/each}
  </defs>

  {#each BODY_VIEWS as v (v)}
    {@const art = ART[v]}
    <g class="figure" class:whole transform="translate({FIGURE_X[v]} 0)">
      <g clip-path="url(#{uid}-{v})">
        <rect x="-190" width="380" height="720" fill="url(#{uid}-skin)" />
        <path fill="url(#{uid}-pants)" d={TROUSERS} />
        <path fill="url(#{uid}-top)" d={art.shirt} />
        <path fill="#8191ca" d={SHOES} />
        <path fill="url(#{uid}-hair)" d={art.hair} />
        <path class="hairline" d={art.hairLines} />
        <g class="glow">
          {#each marks as m, i (i)}
            {#each litOf(m).filter((s) => s.view === v) as s (s.id)}
              <path d={s.d} transform="scale({s.flip} 1)" style:--mark={colourOf(m)} style:--halo={m.hue === null ? undefined : colourOf(m)} style:opacity={m.hue === null ? 0.35 + 0.65 * (m.amount ?? 1) : undefined} />
            {/each}
          {/each}
          {#if activeShapes.some((s) => s.view === v)}
            {@const spreading = reveal && reveal.spot === active ? reveal : null}
            {#if spreading}
              <clipPath id="{uid}-reveal-{spreading.n}">
                <circle cx={spreading.x} cy={spreading.y} r="0">
                  <animate use:begin attributeName="r" from="0" to="800" dur="0.48s" fill="freeze" begin="indefinite" />
                </circle>
              </clipPath>
            {/if}
            <g clip-path={spreading ? `url(#${uid}-reveal-${spreading.n})` : undefined}>
              {#each activeShapes.filter((s) => s.view === v) as s (s.id)}
                <path d={s.d} transform="scale({s.flip} 1)" style:--mark="url(#{uid}-active)" />
              {/each}
            </g>
          {/if}
        </g>
        {#if !readonly}
          {#each SPOT_SHAPES[v] as s (s.id)}
            <path
              class="part"
              data-spot={s.id}
              role="button"
              tabindex="0"
              aria-label={label(s.id)}
              aria-pressed={pressed.has(s.id)}
              transform="scale({s.flip} 1)"
              d="{s.d}Z"
              onclick={click}
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  if (!e.repeat) onpick?.(s.id);
                }
              }}
            />
          {/each}
        {/if}
        <g class="detail">
          <path d={art.seams} />
          <path d={art.folds} opacity="0.55" />
          <path d={art.face} class="face" />
          <path d={art.extra} />
        </g>
      </g>
      <g class="outline">
        {#each OUTLINE[v] as h (h.k)}<path transform="scale({h.k} 1)" d={h.d} />{/each}
      </g>
      {#each preview && preview.view === v ? [preview] : [] as p (p.key)}
        <g class="preview" filter="url(#{uid}-edge)" transition:fade={{ duration: reduced() ? 0 : 130 }}>
          <g clip-path="url(#{uid}-{v})">
            {#each p.shapes as s (s.id)}<path d={s.d} transform="scale({s.flip} 1)" />{/each}
          </g>
        </g>
      {/each}
    </g>
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    height: auto;
    touch-action: manipulation;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  /* The figure keeps the prototype's colours in every theme; its light and lines follow the theme. */
  .light-top {
    stop-color: color-mix(in oklab, var(--focus), rgb(var(--glint)) 55%);
  }
  .light-bottom {
    stop-color: var(--focus);
  }
  .edge-light {
    flood-color: color-mix(in oklab, var(--focus), rgb(var(--glint)) 35%);
  }
  .part {
    cursor: pointer;
    fill: transparent;
    outline: none;
  }
  .part:focus-visible {
    fill: color-mix(in oklab, var(--focus) 35%, transparent);
    stroke: var(--focus);
    stroke-width: 2;
  }
  .preview {
    pointer-events: none;
    fill: var(--focus);
    stroke: var(--focus);
    stroke-width: 2;
  }
  .glow path {
    pointer-events: none;
    fill: var(--mark);
    stroke: var(--mark);
    stroke-width: 2;
    filter: blur(1.4px) drop-shadow(0 0 9px var(--halo, var(--focus)));
  }
  .readonly .glow path {
    filter: blur(1.4px);
  }
  .whole {
    filter: drop-shadow(0 0 9px color-mix(in oklab, var(--focus) 45%, transparent));
  }
  .outline {
    pointer-events: none;
    fill: none;
    stroke: var(--icon);
    stroke-width: 1.5;
    stroke-linejoin: round;
    opacity: 0.3;
  }
  .detail {
    pointer-events: none;
    fill: none;
    stroke: var(--text);
    stroke-width: 2.5;
    stroke-linecap: round;
    opacity: 0.4;
  }
  .face {
    stroke: #516996;
  }
  .hairline {
    fill: none;
    stroke: #adbfef;
    stroke-opacity: 0.33;
    stroke-width: 2;
    stroke-linecap: round;
  }
</style>
