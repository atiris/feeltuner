<script lang="ts" module>
  /** The questions asked this visit per profile, kept only to avoid repeats; nothing is stored. */
  const asked = $state<Record<string, string[]>>({});
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { familyPool, nextQuestion, partnerPool } from '../domain/questions';
  import { t } from './i18n.svelte';
  import { dock } from './dock-state.svelte';
  import { loadPeople, people } from './people-list.svelte';
  import { featureOn, roster } from './profile-state.svelte';
  import { ensureQuestions, questionCategories } from './questions.svelte';
  import { session } from './session.svelte';

  onMount(() => {
    ensureQuestions();
    void loadPeople();
  });

  interface Player {
    id: string;
    name: string;
    kid: boolean;
  }

  /** The household: the device's profiles and the named people of the family group. */
  const players = $derived<Player[]>([
    ...roster.profiles.map((p) => ({ id: `p:${p.id}`, name: p.name || t('profiles.me'), kid: p.kind === 'child' })),
    ...people.list.filter((p) => p.group === 'family').map((p) => ({ id: `n:${p.id}`, name: p.name, kid: false })),
  ]);

  const partnerOn = $derived(featureOn('partner'));
  let mode = $state<'family' | 'partner'>('family');
  let chosen = $state<string[]>([]);
  let turn = $state(0);
  let current = $state<{ player: string; question: string } | null>(null);

  const history = $derived(asked[session.profile.id] ?? []);
  const overrides = $derived(session.profile.questions);
  const picked = $derived(players.filter((p) => chosen.includes(p.id)));

  function toggle(id: string): void {
    chosen = chosen.includes(id) ? chosen.filter((c) => c !== id) : [...chosen, id];
    current = null;
    turn = 0;
  }

  function ask(): void {
    const cats = questionCategories();
    const player = mode === 'family' ? picked[turn % picked.length] : undefined;
    const pool =
      mode === 'partner'
        ? partnerPool(cats, featureOn('sex'))
        : familyPool(cats, { kidMode: dock.kids, kidPlayer: player?.kid, overrides });
    const question = nextQuestion(pool, history);
    if (!question) {
      current = null;
      return;
    }
    asked[session.profile.id] = [...history, question];
    current = { player: player?.name ?? '', question };
    if (player) turn += 1;
  }

  function setMode(m: 'family' | 'partner'): void {
    mode = m;
    current = null;
  }

  const canAsk = $derived(questionCategories().length > 0 && (mode === 'partner' || picked.length > 0));
</script>

<div class="talk">
  <p class="hint">{t(mode === 'partner' ? 'talk.partner.hint' : 'talk.family.hint')}</p>

  {#if partnerOn && !dock.kids}
    <div class="modes" role="group" aria-label={t('talk.title')}>
      <button type="button" class="chip" class:on={mode === 'family'} aria-pressed={mode === 'family'} data-mode="family" onclick={() => setMode('family')}>{t('talk.mode.family')}</button>
      <button type="button" class="chip" class:on={mode === 'partner'} aria-pressed={mode === 'partner'} data-mode="partner" onclick={() => setMode('partner')}>{t('talk.mode.partner')}</button>
    </div>
  {/if}

  {#if mode === 'family'}
    <div class="players" role="group" aria-label={t('talk.players')}>
      <span class="label">{t('talk.players')}</span>
      {#each players as p (p.id)}
        <button type="button" class="chip" class:on={chosen.includes(p.id)} aria-pressed={chosen.includes(p.id)} data-player={p.id} onclick={() => toggle(p.id)}>{p.name}</button>
      {/each}
    </div>
    {#if !picked.length}<p class="hint" data-testid="talk-pick">{t('talk.pick')}</p>{/if}
  {/if}

  {#if current}
    <section class="card glass-card" data-testid="talk-card" aria-live="polite">
      {#if current.player}<span class="who" data-testid="talk-player">{t('talk.for').replace('{name}', current.player)}</span>{/if}
      <p class="question" data-testid="talk-question">{current.question}</p>
    </section>
  {/if}

  <button type="button" class="btn" data-testid="talk-ask" disabled={!canAsk} onclick={ask}>
    {current ? t('talk.next') : t('talk.start')}
  </button>
</div>

<style>
  .talk {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    margin-top: 0.4rem;
    max-width: 44rem;
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-0);
    line-height: 1.5;
  }
  .modes,
  .players {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }
  .label {
    width: 100%;
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: 1rem 1.1rem;
  }
  .who {
    color: var(--text-dim);
    font-size: var(--fs-0);
  }
  .question {
    margin: 0;
    font-size: var(--fs-2, 1.25rem);
    line-height: 1.4;
  }
  .btn {
    align-self: flex-start;
    min-height: 2.75rem;
  }
</style>
