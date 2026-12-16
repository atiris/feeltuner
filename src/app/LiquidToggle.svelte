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

<!-- A drop that pours from side to side: it stretches toward the target and settles inside the track. -->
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
    --w: 4.4rem;
    --h: 2.75rem;
    --d: 2.1rem;
    position: relative;
    flex: none;
    width: var(--w);
    height: var(--h);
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
    transition: transform var(--dur-pour) var(--ease-out);
  }
  .moved .drop {
    transform-origin: right center;
    animation: flow-a var(--dur-pour) var(--ease-out);
  }
  .on .drop {
    transform: translateX(calc(var(--w) - var(--h)));
  }
  .moved.on .drop {
    transform-origin: left center;
    animation-name: flow-b;
  }
  /* The drop stretches from its trailing edge toward the target, so it stays inside the track and never overshoots.
     Two identical keyframe sets so the stretch replays on every change of state. */
  @keyframes flow-a {
    20% {
      scale: 1.3 0.86;
    }
  }
  @keyframes flow-b {
    20% {
      scale: 1.3 0.86;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .drop {
      transition: transform 120ms linear;
      animation: none;
    }
  }
</style>
