<script lang="ts">
  interface Props {
    checked: boolean;
    label: string;
    disabled?: boolean;
    onchange: (next: boolean) => void;
  }
  let { checked, label, disabled = false, onchange }: Props = $props();
  // The stretch plays only after a change, not when the switch first appears.
  let moved = $state(false);
</script>

<!-- A drop that flows from side to side: it stretches as it moves and settles with a small wobble. -->
<button
  type="button"
  role="switch"
  class="toggle"
  class:on={checked}
  class:moved
  aria-checked={checked}
  aria-label={label}
  {disabled}
  onclick={() => {
    moved = true;
    onchange(!checked);
  }}
>
  <span class="drop"></span>
</button>

<style>
  .toggle {
    --w: 3.6rem;
    --h: 2rem;
    --d: 1.5rem;
    position: relative;
    flex: none;
    width: var(--w);
    height: var(--h);
    /* Touch target of at least 44 px around the visual pill. */
    margin: 0.4rem 0;
    padding: 0;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: rgb(255 255 255 / 0.07);
    box-shadow: inset 0 1px 3px rgb(0 0 0 / 0.35);
    cursor: pointer;
    transition:
      background var(--dur-pour) var(--ease-out),
      border-color var(--dur-pour) var(--ease-out);
  }
  .toggle::before {
    content: '';
    position: absolute;
    inset: -0.4rem 0;
  }
  .toggle.on {
    background: color-mix(in oklab, var(--c-calm) 42%, transparent);
    border-color: color-mix(in oklab, var(--c-calm) 70%, white 10%);
  }
  .toggle:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  .toggle:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 3px;
  }
  .drop {
    position: absolute;
    top: calc((var(--h) - var(--d)) / 2 - 1px);
    left: calc((var(--h) - var(--d)) / 2 - 1px);
    width: var(--d);
    height: var(--d);
    border-radius: 50%;
    background: radial-gradient(circle at 35% 30%, white, oklch(0.86 0.03 230) 55%, oklch(0.7 0.06 230));
    box-shadow:
      0 2px 6px rgb(0 0 0 / 0.35),
      inset 0 -2px 3px rgb(0 0 0 / 0.15);
    transform-origin: center;
    transition: transform var(--dur-pour) var(--ease-spring);
  }
  .moved .drop {
    animation: flow-a var(--dur-pour) var(--ease-out);
  }
  .on .drop {
    transform: translateX(calc(var(--w) - var(--h)));
  }
  .moved.on .drop {
    animation-name: flow-b;
  }
  /* Two identical keyframe sets so the stretch replays on every change of state. */
  @keyframes flow-a {
    30% {
      border-radius: 45% 55% 55% 45% / 50%;
      scale: 1.35 0.82;
    }
    65% {
      scale: 0.92 1.08;
    }
  }
  @keyframes flow-b {
    30% {
      border-radius: 55% 45% 45% 55% / 50%;
      scale: 1.35 0.82;
    }
    65% {
      scale: 0.92 1.08;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .drop {
      transition: none;
      animation: none;
    }
  }
</style>
