<script lang="ts">
  import { t } from './i18n.svelte';
  import ProfileList from './ProfileList.svelte';
  import { switcher } from './profile-state.svelte';
  import Sheet from './Sheet.svelte';

  const close = (): void => {
    switcher.open = false;
  };
</script>

<Sheet label={t('profiles.switcher')} onclose={close}>
  <h3>{t('profiles.switcher')}</h3>
  <ProfileList ondone={close} />
</Sheet>

<style>
  h3 {
    margin: 0 0 0.6rem;
    font-size: var(--fs-1);
    font-weight: 600;
  }
</style>
