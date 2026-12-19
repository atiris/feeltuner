<script lang="ts" module>
  import { oklabToSrgb } from '../gfx/color';
  import { conceptLab, foreground } from './stage.svelte';

  // Keep the glass, palette and current animation frame across the welcome/dock handoff.
  const available = ['joy', 'sadness', 'anger', 'fear', 'disgust'];
  export const pigments = Array.from({ length: 2 + Math.floor(Math.random() * 3) }, () => {
    const [id] = available.splice(Math.floor(Math.random() * available.length), 1);
    return oklabToSrgb(conceptLab(id!));
  });

  const glass = document.createElement('canvas');
  glass.style.cssText = 'display:block;width:100%;height:100%';

  function attach(host: HTMLElement) {
    host.append(glass);
    foreground.canvas = glass;
    return {
      destroy() {
        if (glass.parentNode !== host) return;
        glass.remove();
        delete foreground.canvas;
      },
    };
  }
</script>

<span use:attach aria-hidden="true"></span>

<style>
  span {
    position: absolute;
    inset: -25%;
    pointer-events: none;
  }
  /* Lift the glass and pigments together. The face is a separate layer above them. */
  :global([data-theme='dark']) span {
    filter: brightness(1.8) saturate(1.55);
  }
</style>
