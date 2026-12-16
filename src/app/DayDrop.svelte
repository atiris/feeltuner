<script lang="ts">
  import type { DayReward } from '../domain/rewards';
  import DropDot from './DropDot.svelte';
  import FaceDrop from './FaceDrop.svelte';

  interface Props {
    day: DayReward;
    size: number;
    /** Kids read the day as a face sticker. */
    sticker?: boolean;
  }
  let { day, size, sticker = false }: Props = $props();

  /** The day's two heaviest feelings tint the drop. */
  const tint = $derived(day.tint.slice(0, 2).map((t) => t.conceptId));
</script>

{#if sticker}
  <FaceDrop concept={tint[0]!} {size} />
{:else}
  <DropDot concepts={tint} {size} seed={day.seed} />
{/if}
