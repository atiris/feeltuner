<script lang="ts">
  import { BUBBLE_H } from './composer-math';

  interface Props {
    /** Centre and bottom edge of the bubble, and its widest. */
    at: { x: number; bottom: number; width: number };
    /** What Misty asks or tells at this step. */
    say: string;
    /** A second line: what he asks next. */
    ask?: string;
    /** A small dim line above: the sandbox saves nothing. */
    tag?: string;
    /** The choices made so far, as small chips. */
    chips?: string[];
  }
  let { at, say, ask = '', tag = '', chips = [] }: Props = $props();
</script>

<!-- Misty's speech bubble above him in the talk position: at most three lines. -->
<div
  class="says"
  role="status"
  data-role="misty-says"
  style:--x="{at.x}px"
  style:--y="{at.bottom}px"
  style:--w="{at.width}px"
  style:--h="{BUBBLE_H}px"
>
  {#if tag}<p class="tag" data-role="sandbox-tag">{tag}</p>{/if}
  <p class="say" class:short={!!ask || !!tag || chips.length > 0}>{say}</p>
  {#if ask}<p class="ask">{ask}</p>{/if}
  {#if chips.length}
    <ul class="chips" data-role="chips">
      {#each chips as chip (chip)}<li>{chip}</li>{/each}
    </ul>
  {/if}
</div>

<style>
  .says {
    position: absolute;
    left: 0;
    top: 0;
    z-index: 1;
    box-sizing: border-box;
    width: max-content;
    max-width: var(--w);
    max-height: var(--h);
    overflow: hidden;
    padding: 0.4rem 0.9rem;
    border-radius: var(--r-sheet);
    border: 1px solid var(--sheet-line);
    background: var(--sheet-fill);
    box-shadow: 0 18px 40px -18px rgb(var(--shade) / 0.6);
    backdrop-filter: blur(18px);
    font-size: var(--fs-body);
    line-height: 1.25;
    text-align: center;
    transform: translate(calc(var(--x) - 50%), calc(var(--y) - 100%));
    transition: transform var(--dur-base) var(--ease-spring);
    pointer-events: none;
  }
  p {
    margin: 0;
  }
  .say {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    line-clamp: 3;
    overflow: hidden;
  }
  .say.short {
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }
  .ask {
    font-weight: 600;
  }
  .tag {
    font-size: var(--fs-label);
    color: var(--text-dim);
  }
  .chips {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.2rem;
    margin: 0.15rem 0 0;
    padding: 0;
    list-style: none;
  }
  .chips li {
    padding: 0 0.45rem;
    font-size: var(--fs-label);
    border-radius: 999px;
    border: 1px solid var(--glass-line);
  }
  @media (prefers-reduced-motion: reduce) {
    .says {
      transition: none;
    }
  }
</style>
