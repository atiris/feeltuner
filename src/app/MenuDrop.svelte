<script lang="ts">
  import { ICON } from './icons';
  import GlassBead from './GlassBead.svelte';
  import { t } from './i18n.svelte';

  /** The menu's glass bead: three soft lines inside; the drawer grows out of it. */
  let {
    expanded,
    controls,
    onclick,
    el = $bindable(),
  }: { expanded: boolean; controls: string; onclick: () => void; el?: HTMLElement } = $props();
</script>

<GlassBead
  bind:el
  label={t('menu.label')}
  pressed={expanded}
  data-testid="menu-drop"
  data-rim=""
  aria-haspopup="dialog"
  aria-expanded={expanded}
  aria-controls={controls}
  {onclick}
>
  <svg class="lines" viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.menu} /></svg>
</GlassBead>

<style>
  /* The three lines are 24 px wide, a little bigger than a 22 px icon. */
  .lines {
    width: 24px;
    height: 24px;
  }
</style>
