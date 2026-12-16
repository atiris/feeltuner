<script lang="ts">
  import type { CityLight } from '../domain/rewards';

  /**
   * The lit windows of logged days, each inside its district's pool on the field. The
   * caller places the pools; a light whose district has no pool on screen stays dark.
   */
  interface Props {
    lights: readonly CityLight[];
    /** A district's pool in viewport px, undefined when it is not drawn. */
    poolOf: (district: string) => { x: number; y: number; r: number } | undefined;
  }
  let { lights, poolOf }: Props = $props();

  const placed = $derived(
    lights.flatMap((l) => {
      const s = poolOf(l.district);
      return s ? [{ ...l, x: s.x + l.dx * s.r * 0.8, y: s.y + l.dy * s.r * 0.8 }] : [];
    }),
  );
</script>

{#each placed as l (l.key)}
  <i class="light" data-testid="city-light" style:left="{l.x}px" style:top="{l.y}px" style:--glow={l.glow}></i>
{/each}

<style>
  .light {
    position: absolute;
    width: 6px;
    height: 6px;
    margin: -3px 0 0 -3px;
    border-radius: 50%;
    background: oklch(0.96 0.08 95);
    opacity: calc(0.35 + 0.65 * var(--glow));
    box-shadow: 0 0 calc(4px + 6px * var(--glow)) oklch(0.9 0.12 95 / 0.8);
    pointer-events: none;
  }
</style>
