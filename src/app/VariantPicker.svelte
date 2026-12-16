<script lang="ts">
  import { LOOKS } from '../gfx/looks';
  import { t, type MessageKey } from './i18n.svelte';
  import { AREAS, chooseVariant, variantInstruction, variants, type Area, type Verdict } from './variants.svelte';

  const verdicts = $state<Record<Area, Verdict>>({ backdrop: 'more', misty: 'more', menu: 'more' });
  const VERDICTS: Verdict[] = ['more', 'happy'];
  const instruction = $derived(variantInstruction(variants, verdicts));
  let copied = $state(false);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(instruction);
      copied = true;
    } catch {
      copied = false;
    }
  }
</script>

<section class="block glass-card" data-testid="variants" aria-labelledby="variants-intro">
  <p id="variants-intro">{t('variants.intro')}</p>
  {#each AREAS as area (area)}
    <div class="area" data-area={area}>
      <h3>{t(`variants.area.${area}` as MessageKey)}</h3>
      <div class="choices" role="group" aria-label={t(`variants.area.${area}` as MessageKey)}>
        {#each LOOKS as look (look)}
          <button type="button" class="choice" data-look={look} aria-pressed={variants[area] === look} onclick={() => chooseVariant(area, look)}>{look}</button>
        {/each}
      </div>
      <div class="choices" role="group" aria-label={t('variants.verdict')}>
        {#each VERDICTS as v (v)}
          <button type="button" class="choice" data-verdict={v} aria-pressed={verdicts[area] === v} onclick={() => (verdicts[area] = v)}>
            {t(`variants.verdict.${v}` as MessageKey)}
          </button>
        {/each}
      </div>
    </div>
  {/each}
  <button type="button" class="choice copy" data-testid="variants-copy" onclick={copy}>{t('variants.copy')}</button>
  {#if copied}<p role="status">{t('variants.copied')}</p>{/if}
  <p>
    <label>{t('variants.text')}
      <input type="text" readonly value={instruction} data-testid="variants-text" onfocus={(e) => e.currentTarget.select()} />
    </label>
  </p>
</section>

<style>
  .area {
    margin-top: 1rem;
  }
  .choices {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.4rem;
  }
  .choice {
    min-width: 44px;
    min-height: 44px;
    padding: 0 1rem;
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.4);
    background: transparent;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .choice[aria-pressed='true'] {
    background: rgb(255 255 255 / 0.28);
    font-weight: 600;
  }
  .copy {
    margin-top: 1.2rem;
  }
  input {
    display: block;
    width: 100%;
    margin-top: 0.3rem;
    min-height: 44px;
    font: inherit;
  }
</style>
