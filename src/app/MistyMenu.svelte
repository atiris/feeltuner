<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { backOut } from 'svelte/easing';
  import { menuKinds, type MenuKind } from '../domain/composer';
  import { REDUCED_MOTION } from '../gfx/tiers';
  import { openComposerOn } from './composer-state.svelte';
  import { dock } from './dock-state.svelte';
  import { featureOn } from './profile-state.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { KIND_ICON } from './record-kinds';
  import { openRoute } from './router.svelte';
  import { isGuest } from './session.svelte';

  /**
   * Misty's quick menu (`.specify/home-and-records.md`): one column of pills that grows
   * up out of Misty, one per record kind the profile may write. Misty stays in his row.
   */
  interface Props {
    /** Space from the bottom of the screen to the top of Misty's row. */
    above: number;
    onclose: (refocus: boolean) => void;
  }
  let { above, onclose }: Props = $props();

  const DIARY_ICON = 'M6 3.5h10.5a1.5 1.5 0 0 1 1.5 1.5v14.5a1 1 0 0 1-1 1H6zM9 3.5v17M12 8h3.5M12 11h3.5';
  const kinds = $derived(menuKinds(dock.kids, false, isGuest(), featureOn('sex'), featureOn('partner'), featureOn('diary')));
  /** The lowest pill is the nearest to Misty, so the spec order reads from the top down. */
  let list: HTMLElement | undefined = $state();

  function choose(kind: MenuKind): void {
    onclose(false);
    if (kind === 'body') openRoute('body');
    else openComposerOn(kind);
  }

  function keys(e: KeyboardEvent): void {
    const pills = [...(list?.querySelectorAll<HTMLElement>('button') ?? [])];
    const at = pills.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.stopPropagation();
      onclose(true);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      pills[(at + (e.key === 'ArrowDown' ? 1 : -1) + pills.length) % pills.length]?.focus();
    }
  }

  /** Pills bud out of Misty from the bottom up; opacity only with reduced motion. */
  function bud(_: Element, { i }: { i: number }) {
    if (matchMedia(REDUCED_MOTION).matches) return { duration: 160, css: (k: number) => `opacity: ${k}` };
    return {
      delay: (kinds.length - 1 - i) * 40,
      duration: 320,
      easing: backOut,
      css: (k: number, u: number) => `opacity: ${Math.min(1, k * 1.6)}; transform: translateY(${u * 28}px) scale(${0.5 + 0.5 * k})`,
    };
  }

  onMount(() => {
    void tick().then(() => list?.querySelector<HTMLElement>('button')?.focus());
    const outside = (e: PointerEvent): void => {
      if (e.target instanceof Element && !e.target.closest('[data-testid="misty-menu"], .drop')) onclose(false);
    };
    addEventListener('pointerdown', outside);
    addEventListener('hashchange', closeSilently);
    return () => {
      removeEventListener('pointerdown', outside);
      removeEventListener('hashchange', closeSilently);
    };
  });
  const closeSilently = (): void => onclose(false);
</script>

<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
<ul class="menu" data-testid="misty-menu" aria-label={t('quick.label')} style:bottom="{above}px" style:max-height="calc(100dvh - {above}px - var(--header-h) - var(--safe-top))" bind:this={list} onkeydown={keys}>
  {#each kinds as kind, i (kind)}
    <li in:bud={{ i }}>
      <button type="button" class="btn pill" data-kind={kind} onclick={() => choose(kind)}>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d={kind === 'diary' ? DIARY_ICON : KIND_ICON[kind]} /></svg>
        {t(`composer.kind.${kind}` as MessageKey)}
      </button>
    </li>
  {/each}
</ul>

<style>
  .menu {
    position: absolute;
    z-index: 5;
    left: 50%;
    translate: -50% 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
    overflow-y: auto;
  }
  .pill {
    min-width: 11rem;
    min-height: 48px;
    gap: 0.6rem;
  }
  svg {
    width: 20px;
    height: 20px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
