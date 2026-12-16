<script lang="ts">
  import { RATING_MAX, RATING_MIN } from '../domain/intimate';

  /** A 1..5 scale of five drops: tap one, its size is the value. */
  interface Props {
    value: number;
    label: string;
    scale: string;
  }
  let { value = $bindable(), label, scale }: Props = $props();
  const steps = Array.from({ length: RATING_MAX - RATING_MIN + 1 }, (_, i) => RATING_MIN + i);
</script>

<div class="scale" role="radiogroup" aria-label={label} data-scale={scale}>
  <span class="name">{label}</span>
  <div class="drops">
    {#each steps as n (n)}
      <button type="button" class="slot" role="radio" aria-checked={value === n} aria-label={`${label} ${n}/${RATING_MAX}`} onclick={() => (value = n)}>
        <span class="drop" class:on={n <= value} style:--s={`${0.9 + n * 0.28}rem`}></span>
      </button>
    {/each}
  </div>
</div>

<style>
  .scale {
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
    min-width: 0;
  }
  .name {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .drops {
    display: flex;
    align-items: center;
  }
  .slot {
    display: grid;
    place-items: center;
    width: 2.75rem;
    height: 2.75rem;
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
  }
  .drop {
    width: var(--s);
    height: var(--s);
    border-radius: 50%;
    background: rgb(255 255 255 / 0.12);
    border: 1px solid rgb(255 255 255 / 0.28);
    transition:
      background 0.25s,
      transform 0.25s;
  }
  .drop.on {
    background: radial-gradient(circle at 35% 30%, rgb(255 255 255 / 0.55), var(--c-calm) 70%);
    border-color: var(--c-calm);
  }
  .slot[aria-checked='true'] .drop {
    transform: scale(1.12);
  }
  .slot:focus-visible {
    outline: 2px solid var(--c-calm);
    border-radius: 50%;
  }
  @media (prefers-reduced-motion: reduce) {
    .drop {
      transition: none;
    }
  }
</style>
