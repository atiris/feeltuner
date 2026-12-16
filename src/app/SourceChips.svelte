<script lang="ts">
  import { KID_SOURCE_TAGS, OWN_TAGS_MAX, OWN_TAG_NAME_MAX, SOURCE_TAGS, cleanOwnName, cycleSource, ownTagOf, signOf, type Source } from '../domain/sources';
  import { dock } from './dock-state.svelte';
  import { chooseOwnTags } from './profile-state.svelte';
  import { session } from './session.svelte';
  import { t } from './i18n.svelte';
  import { sourceLabel } from './source-label';

  /** "What gave or took energy": a tap is `+`, a second tap `-`, a third clears; own tags per profile. */
  interface Props {
    sources: Source[];
  }
  let { sources = $bindable() }: Props = $props();

  const own = $derived(dock.kids ? [] : (session.profile.ownTags ?? []));
  const tags = $derived<string[]>([...(dock.kids ? KID_SOURCE_TAGS : SOURCE_TAGS), ...own.map(ownTagOf)]);
  let adding = $state(false);
  let draft = $state('');

  const cycle = (tag: string): void => {
    sources = cycleSource(sources, tag);
  };

  async function addOwn(): Promise<void> {
    const name = cleanOwnName(draft);
    draft = '';
    adding = false;
    if (!name || own.length >= OWN_TAGS_MAX) return;
    if (!own.some((n) => n.toLowerCase() === name.toLowerCase())) await chooseOwnTags([...own, name]);
    const tag = ownTagOf(own.find((n) => n.toLowerCase() === name.toLowerCase()) ?? name);
    if (!signOf(sources, tag)) cycle(tag);
  }

  async function removeOwn(name: string): Promise<void> {
    const tag = ownTagOf(name);
    sources = sources.filter((s) => s.tag !== tag);
    await chooseOwnTags(own.filter((n) => n !== name));
  }
</script>

<div class="sources" role="group" aria-label={t('source.title')} data-testid="sources">
  <span class="name">{t(dock.kids ? 'source.title.kid' : 'source.title')}</span>
  <div class="row">
    {#each tags as tag (tag)}
      {@const sign = signOf(sources, tag)}
      <button
        type="button"
        class="chip"
        class:plus={sign === '+'}
        class:minus={sign === '-'}
        data-source={tag}
        data-sign={sign ?? ''}
        aria-label={`${sourceLabel(tag, dock.kids)}: ${t(sign === '+' ? 'source.sign.plus' : sign === '-' ? 'source.sign.minus' : 'source.sign.off')}`}
        onclick={() => cycle(tag)}
      >
        {sign ? sign : ''}{sign ? ' ' : ''}{sourceLabel(tag, dock.kids)}
      </button>
    {/each}
    {#if !dock.kids && own.length < OWN_TAGS_MAX}
      {#if adding}
        <input
          type="text"
          data-role="source-own-input"
          maxlength={OWN_TAG_NAME_MAX}
          bind:value={draft}
          aria-label={t('source.own.label')}
          placeholder={t('source.own.placeholder')}
          onkeydown={(e) => e.key === 'Enter' && void addOwn()}
          onblur={() => void addOwn()}
        />
      {:else}
        <button type="button" class="chip soft" data-role="source-own-add" onclick={() => (adding = true)}>{t('source.own.add')}</button>
      {/if}
    {/if}
  </div>
  {#if own.length}
    <div class="row own" data-role="source-own-list">
      {#each own as name (name)}
        <button type="button" class="chip soft small" aria-label={`${t('source.own.remove')}: ${name}`} onclick={() => void removeOwn(name)}>
          {name} ×
        </button>
      {/each}
    </div>
  {/if}
</div>

<style>
  .sources {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
    margin-top: 0.4rem;
  }
  .name {
    font-size: var(--fs-0);
    color: var(--text-dim);
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4rem;
  }
  .chip {
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    font-size: var(--fs-0);
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.22);
    background: rgb(255 255 255 / 0.07);
    cursor: pointer;
  }
  .chip.plus {
    color: var(--ink-0);
    background: var(--c-calm);
    border-color: transparent;
  }
  .chip.minus {
    color: var(--ink-0);
    background: var(--text);
    border-color: transparent;
  }
  .chip.soft {
    border-style: dashed;
  }
  .chip.small {
    min-height: 2rem;
    padding: 0 0.6rem;
    color: var(--text-dim);
  }
  input {
    min-height: 2.75rem;
    padding: 0 0.9rem;
    font: inherit;
    color: var(--text);
    border-radius: 999px;
    border: 1px solid rgb(255 255 255 / 0.3);
    background: color-mix(in oklab, var(--ink-0) 70%, transparent);
  }
  button:focus-visible {
    outline: 2px solid var(--text);
    outline-offset: 2px;
  }
</style>
