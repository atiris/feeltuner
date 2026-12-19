<script lang="ts">
  import { profileFill } from '../gfx/paint';
  import { seedOf } from '../gfx/variation';
  import { dropShape, driftShape } from './drop-style';
  import { OWNER_ID, type Profile } from '../domain/profile';
  import GuestStart from './GuestStart.svelte';
  import { t } from './i18n.svelte';
  import { ICON } from './icons';
  import { lock } from './lock-state.svelte';
  import PinPad from './PinPad.svelte';
  import { featureOn, roster, switchAsksPin, switchProfile } from './profile-state.svelte';
  import { isGuest, session } from './session.svelte';

  /**
   * The people on this device as cards, each with a quiet line on what it is; a tap switches, asking
   * for the owner's PIN first where the switch needs it (`switchNeedsOwnerPin`). The first row holds
   * the owner and the guest card: the unlocked owner starts guest mode from it, and it stays lit while
   * the guest uses the device. The children follow in their own row, with the add card when `onadd`
   * is given. `ondone` runs after a choice or a closed pad or sheet.
   */
  let { ondone, onadd }: { ondone?: () => void; onadd?: () => void } = $props();

  let asking = $state<Profile | null>(null);
  let lending = $state(false);

  /** Each drop's own resting outline, from which it drifts into random ones (`driftShape`). */
  const shape = (id: string): string => dropShape(seedOf(`profile:${id}`));

  const label = (p: Profile): string => (p.id === OWNER_ID && !p.name ? t('profiles.me') : p.name);
  const about = (p: Profile): string => t(p.id === OWNER_ID ? 'profiles.owner.about' : 'profiles.child.about');
  const guestCard = $derived(isGuest() || (session.profile.id === OWNER_ID && !lock.locked && featureOn('family')));
  const owners = $derived(roster.profiles.filter((p) => p.kind !== 'child'));
  const children = $derived(roster.profiles.filter((p) => p.kind === 'child'));

  async function pick(p: Profile): Promise<void> {
    if (p.id === session.profile.id) return ondone?.();
    if (switchAsksPin(p)) {
      asking = p;
      return;
    }
    await switchProfile(p.id);
    ondone?.();
  }
</script>

{#snippet person(p: Profile)}
  <li>
    <button type="button" class="who" aria-pressed={p.id === session.profile.id} data-profile={p.id} onclick={() => pick(p)}>
      {#if p.pin}
        <svg class="lock" viewBox="0 0 24 24" role="img" aria-label={t('profiles.pinOn')}><path d={ICON.lock} /></svg>
      {/if}
      <span class="drop drift" {@attach driftShape} style:--shape={shape(p.id)} style:--hue={p.hue} style:--profile-fill={profileFill(p.paint)}>
        {#if p.kind === 'child'}
          <svg viewBox="0 0 24 24" aria-hidden="true"
            ><circle class="eye" cx="8.6" cy="9.6" r="1.6" /><circle class="eye" cx="15.4" cy="9.6" r="1.6" /><path d="M7.4 13.8q4.6 4.6 9.2 0" /></svg
          >
        {/if}
      </span>
      <span class="name">{label(p)}</span>
      <span class="about">{about(p)}</span>
    </button>
  </li>
{/snippet}

<div class="rows" data-testid="profile-switcher">
  <ul>
    {#each owners as p (p.id)}{@render person(p)}{/each}
    {#if guestCard}
      <li>
        <button type="button" class="who" aria-pressed={isGuest()} data-testid="profile-guest" onclick={() => (isGuest() ? ondone?.() : (lending = true))}>
          <span class="drop drift guest" {@attach driftShape} style:--shape={shape('guest')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.questions} /></svg></span>
          <span class="name">{t('profiles.guest')}</span>
          <span class="about">{t('profiles.guest.about')}</span>
        </button>
      </li>
    {/if}
  </ul>
  {#if children.length || onadd}
    <ul>
      {#each children as p (p.id)}{@render person(p)}{/each}
      {#if onadd}
        <li>
          <button type="button" class="who" data-testid="chooser-add" onclick={onadd}>
            <span class="drop drift add" {@attach driftShape} style:--shape={shape('add')}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.plus} /></svg></span>
            <span class="name">{t('profiles.add.short')}</span>
            <span class="about">{t('profiles.add.about')}</span>
          </button>
        </li>
      {/if}
    </ul>
  {/if}
</div>

{#if asking}
  <PinPad
    title={t('pin.enter')}
    lockOf={OWNER_ID}
    submit={(pin) => switchProfile(asking!.id, pin)}
    onclose={() => {
      asking = null;
      ondone?.();
    }}
  />
{/if}

{#if lending}
  <GuestStart
    onclose={() => {
      lending = false;
      ondone?.();
    }}
  />
{/if}

<style>
  /* Two cards a row on a phone, larger cards once the width allows; every row centred. */
  .rows {
    container-type: inline-size;
    display: flex;
    flex-direction: column;
    gap: 0.6rem;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.6rem;
  }
  li {
    flex: 0 1 calc(50% - 0.3rem);
    max-width: 10.5rem;
  }
  .who {
    position: relative;
    width: 100%;
    height: 100%;
    min-height: 11.75rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 0.35rem;
    padding: 1.1rem 0.7rem 0.9rem;
    font: inherit;
    color: var(--text);
    border-radius: var(--r-card);
    border: 1px solid var(--card-line);
    background: var(--card-fill);
    cursor: pointer;
  }
  .who[aria-pressed='true'] {
    color: var(--solid-ink);
    border-color: transparent;
    background: var(--solid-fill);
  }
  .name {
    margin-top: 0.25rem;
    font-weight: 600;
  }
  .about {
    font-size: var(--fs-meta);
    line-height: 1.3;
    text-align: center;
    opacity: 0.68;
    hyphens: auto;
    overflow-wrap: break-word;
  }
  /* A PIN guards this profile: a small lock in the card's top right corner. */
  .lock {
    position: absolute;
    top: 0.6rem;
    right: 0.6rem;
    width: 1rem;
    height: 1rem;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
    opacity: 0.7;
  }
  @container (min-width: 32rem) {
    li {
      flex-basis: 13rem;
      max-width: 13rem;
    }
    .who {
      min-height: 13rem;
      padding-inline: 1rem;
    }
    .who .drop {
      width: 4.6rem;
      height: 4.6rem;
    }
  }
  /* The option drop's glass and drift, in the profile's colour. */
  .drop {
    width: 3.8rem;
    height: 3.8rem;
    flex: none;
    display: grid;
    place-items: center;
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 38%), var(--profile-fill, oklch(var(--family-l) var(--family-c) var(--hue)));
    box-shadow:
      inset 0 1.5px 0 rgb(var(--glint) / 0.45),
      inset 0 0 0 1px rgb(var(--glint) / 0.22),
      inset -4px -6px 10px rgb(var(--shade) / 0.18),
      0 4px 10px rgb(var(--shade) / 0.22);
  }
  /* The guest is nobody in particular: a grey drop with a question mark. */
  .drop.guest {
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.55), transparent 38%), oklch(0.72 0 0);
  }
  /* Nobody yet: a pale, almost white drop with a plus. */
  .drop.add {
    background: radial-gradient(circle at 32% 26%, rgb(var(--glint) / 0.6), transparent 38%), oklch(0.94 0.004 265);
  }
  .drop.add svg {
    stroke: oklch(0.5 0.01 265);
  }
  .drop svg {
    width: 72%;
    height: 72%;
    fill: none;
    stroke: var(--drop-ink);
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
  .drop .eye {
    fill: var(--drop-ink);
    stroke: none;
  }
</style>
