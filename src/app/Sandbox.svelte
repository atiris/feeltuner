<script lang="ts">
  import { onMount } from 'svelte';
  import { closeComposer, composer, openSandbox } from './composer-state.svelte';

  /** The sandbox is the composer in a mode that never saves; this view only opens it. */
  onMount(() => {
    openSandbox();
    return () => {
      if (composer.sandbox) closeComposer();
    };
  });
</script>
