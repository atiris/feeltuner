<script lang="ts">
  import { nameTaken } from '../domain/profile';
  import { t } from './i18n.svelte';
  import { addProfile, roster, switchProfile } from './profile-state.svelte';
  import { routeHref } from './routes';
  import Sheet from './Sheet.svelte';
  import WhoStep from './WhoStep.svelte';

  /** A new person on the device, asked like the first run: adult or child, then a name no one else has; then their home. */
  let { onclose }: { onclose: () => void } = $props();

  let kid = $state(false);
  let name = $state('');
  const taken = $derived(nameTaken(roster.profiles, name));
  let busy = $state(false);

  async function add(): Promise<void> {
    busy = true;
    const person = await addProfile(name, kid ? 'child' : 'adult', (roster.profiles.length * 67 + 200) % 360);
    await switchProfile(person.id);
    onclose();
    location.hash = routeHref('');
  }
</script>

<Sheet label={t('profiles.addOnMe')} {onclose}>
  <div class="who" data-testid="add-person">
    <WhoStep bind:kid bind:name title={t('profiles.add.title')} nameLabel={t('profiles.add.name')} ready={!!name.trim() && !taken && !busy} onconfirm={() => void add()}>
      {#if taken}<p class="hint" data-testid="add-person-taken">{t('profiles.add.taken')}</p>{/if}
    </WhoStep>
  </div>
</Sheet>

<style>
  .who {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
</style>
