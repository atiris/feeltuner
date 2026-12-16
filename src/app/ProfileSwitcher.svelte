<script lang="ts">
  import { OWNER_ID, type Profile } from '../domain/profile';
  import { t } from './i18n.svelte';
  import PinPad from './PinPad.svelte';
  import { needsPin, roster, switcher, switchProfile } from './profile-state.svelte';
  import { session } from './session.svelte';
  import Sheet from './Sheet.svelte';

  let asking = $state<Profile | null>(null);

  const label = (p: Profile): string => (p.id === OWNER_ID && !p.name ? t('profiles.me') : p.name);
  const close = (): void => {
    switcher.open = false;
  };

  async function pick(p: Profile): Promise<void> {
    if (p.id === session.profile.id) return close();
    if (needsPin(p.id)) {
      asking = p;
      return;
    }
    await switchProfile(p.id);
    close();
  }
</script>

{#if asking}
  <PinPad
    title={t('pin.enter')}
    lockOf={asking.id}
    submit={(pin) => switchProfile(asking!.id, pin)}
    onclose={() => {
      asking = null;
      close();
    }}
  />
{:else}
  <Sheet label={t('profiles.switcher')} onclose={close}>
    <div data-testid="profile-switcher">
      <h3>{t('profiles.switcher')}</h3>
      <ul>
        {#each roster.profiles as p (p.id)}
          <li>
            <button type="button" class="who" aria-pressed={p.id === session.profile.id} data-profile={p.id} onclick={() => pick(p)}>
              <span class="drop" style:--hue={p.hue}></span>
              <span>{label(p)}</span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  </Sheet>
{/if}

<style>
  h3 {
    margin: 0 0 0.6rem;
    font-size: var(--fs-1);
    font-weight: 600;
  }
  ul {
    list-style: none;
    margin: 0;
    padding: 0;
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(6rem, 1fr));
    gap: 0.5rem;
  }
  .who {
    width: 100%;
    min-height: 6rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.4rem;
    font: inherit;
    color: var(--text);
    border-radius: 1.2rem;
    border: 1px solid rgb(255 255 255 / 0.14);
    background: rgb(255 255 255 / 0.05);
    cursor: pointer;
  }
  .who[aria-pressed='true'] {
    color: var(--glass-ink);
    border-color: transparent;
    background: var(--glass-strong);
  }
  .drop {
    width: 2.6rem;
    height: 2.6rem;
    border-radius: 58% 42% 52% 48% / 50% 56% 44% 50%;
    background: radial-gradient(circle at 32% 26%, rgb(255 255 255 / 0.55), transparent 40%), hsl(var(--hue) 70% 62%);
  }
</style>
