<script lang="ts">
  import { ICON } from './icons';
  import { t } from './i18n.svelte';
  import GlassBead from './GlassBead.svelte';
  import type { FullAutoFill } from 'svelte/elements';

  /** A typed value with its confirm bead at the field's right; Enter or a tap confirms with the keyboard still open. */
  let {
    value = $bindable(''),
    label,
    ready,
    onconfirm,
    testid = 'firstrun-name',
    type = 'text',
    autocomplete = 'off',
    maxlength = 30,
    confirmLabel = t('firstrun.name.confirm'),
    enterkeyhint = 'done',
    bare = false,
    confirmTestid = `${testid}-confirm`,
    oninput,
  }: {
    value?: string;
    label: string;
    /** Whether the bead may confirm the value as it stands. */
    ready: boolean;
    /** Called on confirm; omitted with `bare`, where the caller's own form handles the submit. */
    onconfirm?: () => void;
    /** The input's test id; the bead's is the same with `-confirm`. */
    testid?: string;
    type?: 'text' | 'password' | 'url';
    autocomplete?: FullAutoFill;
    maxlength?: number;
    confirmLabel?: string;
    enterkeyhint?: 'done' | 'go' | 'next';
    /** No own `<form>`: the field is the last of a caller's form, whose submit the bead triggers. */
    bare?: boolean;
    /** Overrides the bead's test id (default: the input's with `-confirm`). */
    confirmTestid?: string;
    oninput?: () => void;
  } = $props();

  const id = $props.id();

  function confirm(e: SubmitEvent): void {
    e.preventDefault();
    if (ready) onconfirm?.();
  }
</script>

{#snippet field()}
  <label for={id}>{label}</label>
  <div class="pill">
    <input {id} {type} bind:value {maxlength} {autocomplete} {enterkeyhint} {oninput} autocapitalize="none" spellcheck="false" data-testid={testid} />
    <GlassBead label={confirmLabel} type="submit" disabled={!ready} data-testid={confirmTestid} onpointerdown={(e) => e.preventDefault()}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.check} /></svg>
    </GlassBead>
  </div>
{/snippet}

{#if bare}
  <div class="name">{@render field()}</div>
{:else}
  <form class="name" onsubmit={confirm}>{@render field()}</form>
{/if}

<style>
  .name {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .pill {
    display: flex;
    align-items: center;
    gap: var(--s-2);
  }
  .pill input {
    flex: 1;
  }
</style>
