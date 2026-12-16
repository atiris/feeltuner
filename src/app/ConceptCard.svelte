<script lang="ts">
  import { conceptLabel } from './concept-label';
  import { dock } from './dock-state.svelte';
  import DropDot from './DropDot.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import Sheet from './Sheet.svelte';

  /** What Misty tells about a feeling he was dropped on: its meaning, an example, how it differs, what it says. */
  interface Props {
    id: string;
    /** Selects the feeling in the current view; null where the view cannot. */
    onchoose: (() => void) | null;
    onclose: () => void;
  }
  let { id, onchoose, onclose }: Props = $props();

  const msg = (key: string): string => t(key as MessageKey);
  const kid = dock.kids;
</script>

<Sheet label={conceptLabel(id)} {onclose}>
  <div class="card" data-testid="concept-card">
    <div class="head">
      <DropDot concepts={[id]} size={44} />
      <h3>{conceptLabel(id)}</h3>
    </div>
    <p>{msg(kid ? `concept.${id}.kid` : `concept.${id}.gloss`)}</p>
    {#if !kid}
      <p><b>{t('tune.compare.example')}:</b> {msg(`concept.${id}.example`)}</p>
      <p><b>{t('tune.compare.contrast')}:</b> {msg(`concept.${id}.contrast`)}</p>
      <p><b>{t('whatnow.tells')}:</b> {msg(`advice.concept.${id}.tells`)}</p>
    {/if}
    <div class="actions">
      {#if onchoose}
        <button type="button" class="btn" onclick={onchoose}>{t('hint.choose')}</button>
      {/if}
      <button type="button" class="btn soft" onclick={onclose}>{t('hint.close')}</button>
    </div>
  </div>
</Sheet>

<style>
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  .head {
    display: flex;
    align-items: center;
    gap: 0.7rem;
  }
  p {
    margin: 0;
    line-height: 1.45;
  }
</style>
