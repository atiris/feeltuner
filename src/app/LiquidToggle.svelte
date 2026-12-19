<script lang="ts">
  interface Props {
    checked: boolean;
    label: string;
    describedBy?: string;
    disabled?: boolean;
    testid?: string;
    onchange: (next: boolean) => void;
  }
  let { checked, label, describedBy, disabled = false, testid, onchange }: Props = $props();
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
  aria-describedby={describedBy}
  data-testid={testid}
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
    --w: 52px;
    --h: 32px;
    --d: 24px;
    position: relative;
    flex: none;
    width: var(--w);
    height: var(--tap);
    padding: 0;
    border: 0;
    background: none;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  /* The track: clear glass off, solid glass on; the hit area around it is the full tap height. */
  .toggle::before {
    content: '';
    position: absolute;
    inset: calc((var(--tap) - var(--h)) / 2) 0;
    border-radius: 999px;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
    transition:
      background var(--dur-base) var(--ease-out),
      border-color var(--dur-base) var(--ease-out);
  }
  .toggle.on::before {
    border-color: transparent;
    background: var(--solid-fill);
  }
  .toggle:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
  .drop {
    position: absolute;
    top: calc((var(--tap) - var(--d)) / 2);
    left: calc((var(--h) - var(--d)) / 2);
    width: var(--d);
    height: var(--d);
    border-radius: 50%;
    background: var(--solid-fill);
    box-shadow: 0 2px 6px rgb(var(--shade) / 0.35);
    transition:
      transform var(--dur-base) var(--ease-out),
      background var(--dur-base) var(--ease-out);
  }
  .moved .drop {
    transform-origin: right center;
    animation: flow-a var(--dur-base) var(--ease-out);
  }
  .on .drop {
    transform: translateX(calc(var(--w) - var(--h)));
    background: var(--solid-ink);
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
