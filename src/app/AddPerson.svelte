<script lang="ts">
  import { nameTaken } from '../domain/profile';
  import { t } from './i18n.svelte';
  import ConfirmField from './ConfirmField.svelte';
  import { addChild, roster, switchProfile } from './profile-state.svelte';
  import { routeHref } from './routes';
  import Sheet from './Sheet.svelte';

  /** A child on the device (the owner adds them) with a name no one else has; then the child's home. */
  let { onclose }: { onclose: () => void } = $props();

  let name = $state('');
  const taken = $derived(nameTaken(roster.profiles, name));
  let busy = $state(false);

  async function add(): Promise<void> {
    busy = true;
    const child = await addChild(name, (roster.profiles.length * 67 + 200) % 360);
    busy = false;
    await switchProfile(child.id);
    onclose();
    location.hash = routeHref('');
  }
</script>

<Sheet label={t('profiles.addChild')} {onclose}>
  <div class="who" data-testid="add-person">
    <h2>{t('profiles.add.title')}</h2>
    <ConfirmField bind:value={name} label={t('profiles.add.name')} ready={!!name.trim() && !taken && !busy} testid="add-person-name" onconfirm={() => void add()} />
    {#if taken}<p class="hint" data-testid="add-person-taken">{t('profiles.add.taken')}</p>{/if}
  </div>
</Sheet>

<style>
  .who {
    display: flex;
    flex-direction: column;
    gap: 0.8rem;
  }
  h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 600;
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
</style>
