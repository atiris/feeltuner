<script lang="ts">
  import { NOTE_MAX } from '../domain/entry';
  import NoteCount from './NoteCount.svelte';

  /** The one optional note every record ends with: the body page's textarea. */
  let { value = $bindable(''), label, testid }: { value?: string; label: string; testid?: string } = $props();
</script>

<label class="note">
  <textarea rows="3" maxlength={NOTE_MAX} data-testid={testid} aria-label={label} placeholder={label} bind:value></textarea>
  <NoteCount text={value} />
</label>

<style>
  .note {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: var(--s-1);
    width: 100%;
  }
  textarea {
    width: 100%;
    min-height: 5rem;
    resize: vertical;
  }
  textarea:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
</style>
