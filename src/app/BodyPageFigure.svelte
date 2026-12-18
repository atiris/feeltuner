<script lang="ts">
  import { BODY_VIEWS, spotsOf } from '../domain/body-spots';
  import { regionFill } from './body-figure';
  import {
    ART,
    FIGURE_X,
    OUTLINE_HALF,
    PAGE_VIEW_H,
    PAGE_VIEW_W,
    SHAPE_BY_ID,
    SHOES,
    SPOT_SHAPES,
    TROUSERS,
    type SpotShape,
  } from './body-spots-geometry';

  /**
   * The body page figure: the back (left) and the front (right) side by side. A tap on
   * a part picks it; a tap near the border of two parts picks both. Marks glow white
   * (a sensation) or in their feeling's hue; the picked spot glows while its panel is open.
   */
  interface Props {
    marks: readonly { spot: string; hue: number | null; strength?: number }[];
    /** The spot value being edited or placed. */
    active?: string;
    whole?: boolean;
    /** The accessible name of a spot id. */
    label: (id: string) => string;
    onpick: (spot: string) => void;
  }
  let { marks, active, whole = false, label, onpick }: Props = $props();

  const uid = $props.id();
  const flat = (v: 'front' | 'back'): readonly SpotShape[] => SPOT_SHAPES[v];
  const outline = [1, -1].map((k) => `scale(${k} 1)`);
  const RAYS = Array.from({ length: 16 }, (_, i) => [Math.cos((i * Math.PI) / 8), Math.sin((i * Math.PI) / 8)] as const);
  /** Space around a tap, in figure units, that counts as the border to a neighbour. */
  const band = (s: SpotShape): number => Math.max(7, Math.min(20, 0.19 * s.size));

  let svg: SVGSVGElement | undefined = $state();

  /** The neighbouring part within the band of the tap, as the prototype's ray test: stops at air gaps. */
  function neighbour(part: SVGElement, shape: SpotShape, x: number, y: number): string | undefined {
    if (!svg) return undefined;
    const scale = svg.getScreenCTM()?.a ?? 1;
    const limit = band(shape);
    let blocked = 0;
    for (let r = 2; r < limit + 2; r += 2) {
      const radius = Math.min(r, limit);
      for (let i = 0; i < RAYS.length; i++) {
        if (blocked & (1 << i)) continue;
        const [dx, dy] = RAYS[i]!;
        const hit = document.elementFromPoint(x + radius * scale * dx!, y + radius * scale * dy!);
        if (hit === part) continue;
        const id = hit instanceof SVGElement && hit.parentNode === part.parentNode ? hit.dataset.spot : undefined;
        const other = id ? SHAPE_BY_ID.get(id) : undefined;
        if (other && radius <= band(other) + 1) return other.id;
        blocked |= 1 << i;
      }
    }
    return undefined;
  }

  function click(e: MouseEvent): void {
    const part = e.currentTarget as SVGElement;
    const shape = part?.dataset.spot ? SHAPE_BY_ID.get(part.dataset.spot) : undefined;
    if (!part || !shape) return;
    // A keyboard "click" has no position: no neighbour then.
    const other = e.detail === 0 ? undefined : neighbour(part, shape, e.clientX, e.clientY);
    onpick(other ? `${shape.id}+${other}` : shape.id);
  }

  const litOf = (spot: string | undefined): SpotShape[] =>
    spotsOf(spot).flatMap((id) => {
      const s = SHAPE_BY_ID.get(id);
      return s ? [s] : [];
    });
  const fillOf = (m: { hue: number | null; strength?: number }): string =>
    m.hue === null ? 'oklch(0.98 0.02 85 / 0.86)' : regionFill(m.hue, m.strength ? 0.4 + 0.12 * m.strength : 0.85);
</script>

<svg
  bind:this={svg}
  class:whole
  viewBox="0 0 {PAGE_VIEW_W} {PAGE_VIEW_H}"
  role="group"
>
  <defs>
    <linearGradient id="{uid}-skin" x2="0.22" y2="1">
      <stop stop-color="#fff6ea" />
      <stop offset="0.44" stop-color="#f1dcc4" />
      <stop offset="1" stop-color="#d9b896" />
    </linearGradient>
    <linearGradient id="{uid}-top" x2="0.3" y2="1">
      <stop stop-color="#d49a62" />
      <stop offset="1" stop-color="#9a6238" />
    </linearGradient>
    <linearGradient id="{uid}-pants" x2="0" y2="1">
      <stop stop-color="#6e4a34" />
      <stop offset="1" stop-color="#4b3122" />
    </linearGradient>
    <linearGradient id="{uid}-hair" x2="0.28" y2="1">
      <stop stop-color="#6b4a35" />
      <stop offset="1" stop-color="#3c2819" />
    </linearGradient>
    <filter id="{uid}-glow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="1.6" />
    </filter>
    {#each BODY_VIEWS as v (v)}
      <clipPath id="{uid}-{v}">
        {#each outline as tr (tr)}<path transform={tr} d="{OUTLINE_HALF}Z" />{/each}
      </clipPath>
    {/each}
  </defs>

  {#each BODY_VIEWS as v (v)}
    {@const art = ART[v]}
    <g class="figure" class:glow={whole} transform="translate({FIGURE_X[v]} 0)">
      <g clip-path="url(#{uid}-{v})">
        <rect x="-190" width="380" height="720" fill="url(#{uid}-skin)" />
        <path fill="url(#{uid}-pants)" d={TROUSERS} />
        <path fill="url(#{uid}-top)" d={art.shirt} />
        <path fill="#c79a74" d={SHOES} />
        <path fill="url(#{uid}-hair)" d={art.hair} />
        <path class="hairline" d={art.hairLines} />
        {#each marks as m, i (i)}
          {#each litOf(m.spot).filter((s) => s.view === v) as s (s.id)}
            <path class="mark" d={s.d} transform="scale({s.flip} 1)" fill={fillOf(m)} stroke={fillOf(m)} filter="url(#{uid}-glow)" />
          {/each}
        {/each}
        {#each litOf(active).filter((s) => s.view === v) as s (s.id)}
          <path class="picked" d={s.d} transform="scale({s.flip} 1)" />
        {/each}
        {#each flat(v) as s (s.id)}
          <path
            class="part"
            data-spot={s.id}
            role="button"
            tabindex="0"
            aria-label={label(s.id)}
            aria-pressed={marks.some((m) => spotsOf(m.spot).includes(s.id))}
            transform="scale({s.flip} 1)"
            d="{s.d}Z"
            onclick={click}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onpick(s.id);
              }
            }}
          />
        {/each}
        <g class="detail">
          <path d={art.seams} />
          <path d={art.folds} opacity="0.55" />
          <path d={art.face} class="face" />
          <path d={art.extra} />
        </g>
      </g>
    </g>
  {/each}
</svg>

<style>
  svg {
    display: block;
    width: 100%;
    touch-action: manipulation;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .part {
    cursor: pointer;
    fill: transparent;
    outline: none;
    transition: fill 140ms ease-out;
  }
  .part:hover {
    fill: rgb(var(--glint) / 0.22);
  }
  .part:focus-visible {
    fill: rgb(var(--glint) / 0.3);
    stroke: var(--drop-ink);
    stroke-width: 2;
  }
  .mark {
    pointer-events: none;
    stroke-width: 2;
  }
  .picked {
    pointer-events: none;
    fill: rgb(var(--glint) / 0.28);
    stroke: rgb(var(--glint) / 0.95);
    stroke-width: 2.5;
  }
  .glow {
    filter: drop-shadow(0 0 9px rgb(255 238 210 / 0.55));
  }
  .detail {
    pointer-events: none;
    fill: none;
    stroke: rgb(255 244 230 / 0.7);
    stroke-width: 2.5;
    stroke-linecap: round;
    opacity: 0.6;
  }
  .face {
    stroke: #8a6446;
  }
  .hairline {
    fill: none;
    stroke: rgb(255 230 200 / 0.3);
    stroke-width: 2;
    stroke-linecap: round;
  }
  @media (prefers-reduced-motion: reduce) {
    .part {
      transition: none;
    }
  }
</style>
