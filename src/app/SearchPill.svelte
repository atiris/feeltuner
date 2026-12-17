<script lang="ts">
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
  <svg class="lens" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4 4" /></svg>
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
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7 7 17" /></svg>
      </GlassBead>
    </span>
  {/if}
</div>

<style>
  .pill {
    position: relative;
    flex: 1 1 12rem;
    min-width: 0;
  }
  .lens {
    position: absolute;
    left: var(--s-4);
    top: 14px;
    width: 20px;
    height: 20px;
    fill: none;
    stroke: var(--text-dim);
    stroke-width: 2;
    stroke-linecap: round;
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
