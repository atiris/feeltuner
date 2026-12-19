<script lang="ts">
  import { ICON } from './icons';
  import type { HTMLInputAttributes } from 'svelte/elements';
  import GlassBead from './GlassBead.svelte';
  import { t } from './i18n.svelte';

  /**
   * The search pill (`.specify/design-rules.md`, Text input and search pill): a text input
   * with a 20 px search icon at the left and a clear bead at the right once there is text.
   */
  interface Props extends Omit<HTMLInputAttributes, 'value' | 'oninput'> {
    value: string;
    label: string;
    /** Every edit, typed or cleared. */
    oninput?: () => void;
    el?: HTMLInputElement;
  }
  let { value = $bindable(), label, oninput, el = $bindable(), ...rest }: Props = $props();
</script>

<div class="pill">
  <svg class="lens" viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.search} /></svg>
  <input
    type="search"
    {...rest}
    autocomplete="off"
    spellcheck="false"
    aria-label={label}
    placeholder={label}
    bind:this={el}
    bind:value
    {oninput}
  />
  {#if value}
    <span class="clear-hit">
      <GlassBead
        label={t('choice.clear')}
        style="width: 32px; height: 32px"
        onclick={() => {
          value = '';
          oninput?.();
          el?.focus();
        }}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.close} /></svg>
      </GlassBead>
    </span>
  {/if}
</div>

<style>
  .pill {
    position: relative;
    min-width: 0;
  }
  .lens {
    position: absolute;
    left: var(--s-4);
    top: 14px;
    width: 20px;
    height: 20px;
    color: var(--text-dim);
    pointer-events: none;
  }
  input {
    width: 100%;
    height: var(--tap);
    padding: 0 calc(var(--tap) - 4px) 0 calc(var(--s-4) + 28px);
    font: inherit;
    font-size: var(--fs-body);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid var(--glass-line);
    background: var(--glass-fill);
    backdrop-filter: blur(10px);
    appearance: none;
  }
  input::placeholder {
    color: var(--text-dim);
  }
  input::-webkit-search-cancel-button {
    display: none;
  }
  .clear-hit {
    position: absolute;
    right: 0;
    top: 0;
    width: var(--tap);
    height: var(--tap);
    display: grid;
    place-items: center;
  }
</style>
