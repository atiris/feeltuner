<script lang="ts" module>
  /** The questions asked this visit per profile, kept only to avoid repeats; nothing is stored. */
  const asked = $state<Record<string, string[]>>({});
</script>

<script lang="ts">
  import { onMount } from 'svelte';
  import { getDb } from '../data/db';
  import { listPeers, listSnapshots } from '../data/peers';
  import { familyPool, lowerLimits, nextQuestion, ownLimits, partnerPool, SPICE_RANGE, TRUST_RANGE, type QuestionLimits } from '../domain/questions';
  import Scale from './Scale.svelte';
  import { t, type MessageKey } from './i18n.svelte';
  import { dock } from './dock-state.svelte';
  import { loadPeople, people } from './people-list.svelte';
  import { chooseQuestionLimits, featureOn, roster } from './profile-state.svelte';
  import { ensureQuestions, questionCategories } from './questions.svelte';
  import { activeId, session } from './session.svelte';
  import { shareOut } from './share-out';

  onMount(() => {
    ensureQuestions();
    void loadPeople();
    void loadPartnerLimits();
  });

  /** The limits the marked partner sent in their latest snapshot; none when they set none. */
  let partnerLimits = $state<QuestionLimits | undefined>();

  async function loadPartnerLimits(): Promise<void> {
    try {
      const db = await getDb();
      const partner = (await listPeers(db, activeId())).find((p) => p.partner);
      const snap = partner && (await listSnapshots(db, activeId())).find((s) => s.peerId === partner.peerId);
      partnerLimits = snap?.snapshot.questionLimits;
    } catch {
      partnerLimits = undefined;
    }
  }

  interface Player {
    id: string;
    name: string;
    kid: boolean;
  }

  /** The household: the device's profiles and the named people of the family group. */
  const players = $derived<Player[]>([
    ...roster.profiles.map((p) => ({ id: `p:${p.id}`, name: p.name || t('profiles.me'), kid: p.kind === 'child' })),
    ...people.list.filter((p) => p.groups.includes('family')).map((p) => ({ id: `n:${p.id}`, name: p.name, kid: false })),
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
        ? partnerPool(cats, featureOn('sex'), limits)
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

  /** Spice above 0 only for the adult (the owner profile); the remembered limits prefill a new game. */
  const adult = $derived(session.profile.kind === 'owner');
  const remembered = $derived(ownLimits(session.profile.questionLimits, adult));
  let spice = $derived(remembered.spice);
  let trust = $derived(remembered.trust);
  const words = (scale: 'spice' | 'trust', [lo, hi]: readonly [number, number]): string[] =>
    Array.from({ length: hi - lo + 1 }, (_, i) => t(`talk.${scale}.${lo + i}` as MessageKey));
  /** The draw goes by the lower of the own tracks and the partner's limits. */
  const limits = $derived(lowerLimits({ spice, trust }, partnerLimits));
  const fitting = $derived(mode === 'partner' ? partnerPool(questionCategories(), featureOn('sex'), limits).length : 0);
  /** Saved, and sent to the marked partner when the relay is on. */
  async function saveLimits(): Promise<void> {
    await chooseQuestionLimits({ spice, trust });
    void shareOut();
  }
  const word = (scale: 'spice' | 'trust', level: number): string => t(`talk.${scale}.${level}` as MessageKey).toLocaleLowerCase();

  const canAsk = $derived(questionCategories().length > 0 && (mode === 'partner' || picked.length > 0));
</script>

<div class="talk">
  <p class="hint">{t(mode === 'partner' ? 'talk.partner.hint' : 'talk.family.hint')}</p>

  {#if partnerOn && !dock.kids}
    <div class="seg" role="tablist" aria-label={t('talk.title')}>
      <button type="button" role="tab" aria-selected={mode === 'family'} data-mode="family" onclick={() => setMode('family')}>{t('talk.mode.family')}</button>
      <button type="button" role="tab" aria-selected={mode === 'partner'} data-mode="partner" onclick={() => setMode('partner')}>{t('talk.mode.partner')}</button>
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

  {#if mode === 'partner' && !current}
    <div class="limits" data-testid="talk-limits">
      {#if adult}
        <Scale bind:value={spice} label={t('talk.spice')} min={SPICE_RANGE[0]} max={SPICE_RANGE[1]} levels={words('spice', SPICE_RANGE)} optional={false} scale="spice" oncommit={saveLimits} />
      {/if}
      <Scale bind:value={trust} label={t('talk.trust')} min={TRUST_RANGE[0]} max={TRUST_RANGE[1]} levels={words('trust', TRUST_RANGE)} optional={false} scale="trust" oncommit={saveLimits} />
      {#if partnerLimits}
        <p class="hint" data-testid="talk-partner-limits">
          {t('talk.partnerLimits').replace('{spice}', word('spice', partnerLimits.spice)).replace('{trust}', word('trust', partnerLimits.trust))}
        </p>
      {/if}
      {#if questionCategories().length && fitting < 5}<p class="hint" data-testid="talk-few">{t('talk.few').replace('{n}', String(fitting))}</p>{/if}
    </div>
  {/if}

  {#if current}
    <section class="card glass-card" data-testid="talk-card" aria-live="polite">
      {#if current.player}<span class="who" data-testid="talk-player">{t('talk.for').replace('{name}', current.player)}</span>{/if}
      <p class="question" data-testid="talk-question">{current.question}</p>
    </section>
  {/if}

  <div class="actions">
    <button type="button" class="btn primary" data-testid="talk-ask" disabled={!canAsk} onclick={ask}>
      {current ? t('talk.next') : t('talk.start')}
    </button>
    {#if mode === 'partner' && current}
      <button type="button" class="btn" data-testid="talk-new" onclick={() => (current = null)}>{t('talk.newGame')}</button>
    {/if}
  </div>
</div>

<style>
  .talk {
    display: flex;
    flex-direction: column;
    gap: 0.7rem;
    margin-top: 0.4rem;
  }
  .hint {
    margin: 0;
    color: var(--text-dim);
    font-size: var(--fs-meta);
    line-height: 1.5;
  }
  .players {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
  }
  .label {
    width: 100%;
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .limits {
    display: flex;
    flex-direction: column;
    gap: 0.9rem;
    max-width: 26rem;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    padding: var(--s-4);
  }
  .who {
    color: var(--text-dim);
    font-size: var(--fs-meta);
  }
  .question {
    margin: 0;
    font-size: var(--fs-title);
    font-weight: 500;
    line-height: 1.4;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }
</style>
