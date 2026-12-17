<script lang="ts">
  import type { HelpTopic } from '../domain/help';
  import { t } from './i18n.svelte';
  import { helpHref } from './routes';

  interface Props {
    topic: HelpTopic;
  }
  let { topic }: Props = $props();
</script>

<a class="help" href={helpHref(topic)} aria-label={t('helpcenter.open')} title={t('helpcenter.open')}><span>?</span></a>

<style>
  /* A 44 px target around the small mark. */
  .help {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 2.75rem;
    height: 2.75rem;
    margin: -0.55rem -0.55rem -0.55rem -0.15rem;
    vertical-align: middle;
    color: var(--text);
    font-size: var(--fs-body);
    font-weight: 600;
    text-decoration: none;
  }
  /* The glass bead recipe (GlassBead) at the small size of the search pill's clear bead. */
  .help span {
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    border: 1px solid var(--glass-line);
    background:
      radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.5) 0 6%, transparent 22%),
      var(--glass-fill);
    box-shadow:
      inset 0 1px 0 rgb(255 255 255 / 0.3),
      0 3px 8px rgb(0 0 0 / 0.28);
    transition: border-color var(--dur-fast) var(--ease-out);
  }
  .help:hover span,
  .help:focus-visible span {
    border-color: var(--glass-line-hover);
  }
</style>
