<script lang="ts">
  import { nameTaken, type ChildWriter } from '../domain/profile';
  import { t } from './i18n.svelte';
  import ConfirmField from './ConfirmField.svelte';
  import PinPad from './PinPad.svelte';
  import { choosePin } from './pin-flows';
  import { addChild, ownerHasPin, roster, switchProfile } from './profile-state.svelte';
  import { routeHref } from './routes';
  import { session } from './session.svelte';
  import Sheet from './Sheet.svelte';
  import WriterChoice from './WriterChoice.svelte';

  /**
   * A child on the device (the owner adds them): a name no one else has and who writes. A child
   * who writes alone leaves only with the owner's PIN, so an owner without one chooses it first;
   * cancelling that adds no one. Then the child's home.
   */
  let { onclose }: { onclose: () => void } = $props();

  let name = $state('');
  let writer = $state<ChildWriter>('parent');
  const taken = $derived(nameTaken(roster.profiles, name));
  let busy = $state(false);
  let pinning = $state(false);

  async function add(): Promise<void> {
    busy = true;
    const child = await addChild(name, writer, (roster.profiles.length * 67 + 200) % 360);
    busy = false;
    if (!child) return;
    await switchProfile(child.id);
    onclose();
    location.hash = routeHref('');
  }

  function confirm(): void {
    if (writer === 'child' && !ownerHasPin()) pinning = true;
    else void add();
  }

  const pad = $derived.by(() => {
    const own = choosePin(session.profile);
    return {
      ...own,
      submit: async (pin: string) => {
        const check = await own.submit(pin);
        if (check.ok) setTimeout(() => void add(), 0);
        return check;
      },
    };
  });
</script>

{#if pinning}
  <PinPad title={pad.title} confirm submit={pad.submit} onclose={() => (pinning = false)} />
{:else}
  <Sheet label={t('profiles.addChild')} {onclose}>
    <div class="who" data-testid="add-person">
      <h2>{t('profiles.add.title')}</h2>
      <WriterChoice bind:writer />
      <ConfirmField bind:value={name} label={t('profiles.add.name')} ready={!!name.trim() && !taken && !busy} testid="add-person-name" onconfirm={confirm} />
      {#if taken}<p class="hint" data-testid="add-person-taken">{t('profiles.add.taken')}</p>{/if}
    </div>
  </Sheet>
{/if}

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
