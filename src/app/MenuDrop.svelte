<script lang="ts">
  import { t } from './i18n.svelte';

  /** The menu's glass droplet top right: Misty's rim and highlight, three soft lines inside. */
  let {
    expanded,
    controls,
    onclick,
    el = $bindable(),
  }: { expanded: boolean; controls: string; onclick: () => void; el?: HTMLButtonElement } = $props();

  /** Set on a press, cleared when the wobble ends, so every press wobbles again. */
  let pressed = $state(false);
</script>

<button
  class="menu-drop"
  class:wobble={pressed}
  type="button"
  data-testid="menu-drop"
  bind:this={el}
  aria-label={t('menu.label')}
  aria-haspopup="dialog"
  aria-expanded={expanded}
  aria-controls={controls}
  onpointerdown={() => (pressed = true)}
  onanimationend={() => (pressed = false)}
  {onclick}
>
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 8.5h9M6.5 12h11M7.5 15.5h9" /></svg>
</button>

<style>
  /* Clear water refracting the page: a blurred see-through body, a bright rim toward the
     light, a darker one below, the specular highlight and a soft contact shadow. */
  .menu-drop {
    width: 44px;
    height: 44px;
    padding: 0;
    display: grid;
    place-items: center;
    border: none;
    border-radius: 52% 48% 50% 50% / 48% 50% 50% 52%;
    color: var(--text);
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.8) 0 7%, transparent 18%),
      radial-gradient(circle at 66% 78%, rgb(255 255 255 / 0.22) 0 10%, transparent 26%),
      radial-gradient(circle at 50% 50%, transparent 58%, rgb(255 255 255 / 0.28) 100%),
      color-mix(in oklab, var(--ink-0) 22%, transparent);
    box-shadow:
      inset 0 1.5px 0.5px rgb(255 255 255 / 0.4),
      inset 0 -2px 4px rgb(0 0 0 / 0.25),
      0 3px 8px rgb(0 0 0 / 0.28);
    backdrop-filter: blur(3px) saturate(1.4);
    pointer-events: auto;
    cursor: pointer;
    -webkit-tap-highlight-color: transparent;
  }
  .wobble {
    animation: wobble 480ms cubic-bezier(0.3, 0.7, 0.4, 1);
  }
  @keyframes wobble {
    20% {
      transform: scale(1.12, 0.88);
    }
    45% {
      transform: scale(0.94, 1.06);
    }
    70% {
      transform: scale(1.03, 0.97);
    }
  }
  svg {
    width: 22px;
    height: 22px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    opacity: 0.85;
    filter: drop-shadow(0 1px 1px rgb(0 0 0 / 0.4));
  }
  @media (prefers-reduced-motion: reduce) {
    .wobble {
      animation: none;
    }
  }
</style>
