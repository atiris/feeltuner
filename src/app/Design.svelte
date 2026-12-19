<script lang="ts">
  import { ICON } from './icons';
  import type { Snippet } from 'svelte';
  import { langSetting, t, type MessageKey } from './i18n.svelte';
  import type { ChoiceOption } from './choice-order';
  import { toggleFilter, type FilterId } from '../domain/filter';
  import ChipGroup from './ChipGroup.svelte';
  import ConfirmField from './ConfirmField.svelte';
  import HuePicker from './HuePicker.svelte';
  import GlassBead from './GlassBead.svelte';
  import DropDot from './DropDot.svelte';
  import OptionDrop from './OptionDrop.svelte';
  import ConceptCard from './ConceptCard.svelte';
  import { conceptLabel } from './concept-label';
  import { dropSize } from './drop-grid';
  import { GAMES_BEAD, TOGGLE_BEADS } from './footer-beads';
  import { basicIds } from '../domain/model';
  import FeelingDrill from './FeelingDrill.svelte';
  import FaceDrop from './FaceDrop.svelte';
  import Scale from './Scale.svelte';
  import LiquidToggle from './LiquidToggle.svelte';
  import ToggleRow from './ToggleRow.svelte';
  import ChoicePanel from './ChoicePanel.svelte';
  import { languageOptions, languageSummary, pickLanguage } from './language-choice';
  import NeedChips from './NeedChips.svelte';
  import Sheet from './Sheet.svelte';
  import BodySpotPanel from './BodySpotPanel.svelte';
  import { newMark } from '../domain/body';
  import { showToast } from './toast-state.svelte';

  /**
   * The live catalogue of `.specify/design-rules.md`: every component in its states, built
   * from the real components and the theme's classes, so it cannot drift from the app.
   * Hover and focus are live: point at a piece or move to it with Tab.
   */
  const SECTIONS = ['glass', 'bead', 'drop', 'grid', 'footer', 'option', 'button', 'chip', 'tabs', 'choice', 'scale', 'input', 'inputconfirm', 'mixer', 'toggle', 'card', 'sheet', 'bodyspot', 'frame', 'toast'] as const;
  const title = (s: (typeof SECTIONS)[number]): string => t(`design.${s}` as MessageKey);

  let tab = $state(0);
  let scale = $state(3);
  let toggleOn = $state(true);
  let demoFaces = $state(false);
  let toggleOff = $state(false);
  let demoEmpty = $state('');
  let demoFilled = $state('Misty');
  let demoLogin = $state('misty.pond');
  let demoPass = $state('');
  let demoPaint = $state<import('../gfx/color').Lab>();
  let demoHue = $state(200);
  let needs = $state<string[]>(['rest']);
  let tone = $state<FilterId[]>(['pleasant']);
  let wordsSet = $state(3);
  let wordsUnset = $state(0);
  let hours = $state(-1);
  const energyWords = [1, 2, 3, 4, 5].map((n) => t(`bodypage.energy.${n}` as MessageKey));
  let sheetOpen = $state(false);
  let cardOpen = $state(false);
  let spotOpen = $state(false);
  let spotMark = $state(newMark('chest'));
  const sample: ChoiceOption[] = Array.from({ length: 16 }, (_, i) => ({
    id: `s${i}`,
    label: `${t('design.choice.item')} ${i + 1}`,
    hint: i % 4 === 0 ? t('design.choice.hint') : undefined,
    preferred: i === 3 || i === 9,
  }));
  let picked = $state<string[]>(['s3']);

  /** The one glass held in a state: the control's own hover or press values, so the look is the real one. */
  const GLASS_STATES = [
    { key: 'design.state.rest', style: '' },
    { key: 'design.state.hover', style: '--fill: var(--fill-hover); --line: var(--line-hover); --shadow: var(--shadow-hover)' },
    { key: 'design.state.press', style: '--fill: var(--fill-press); --line: var(--line-press)' },
  ] as const;

  /** The contents jump within the page: a plain anchor would change the route. */
  function jump(e: MouseEvent, s: string): void {
    e.preventDefault();
    document.getElementById(`design-${s}`)?.scrollIntoView();
  }
</script>

<div class="design" data-testid="design">
  <p class="intro">{t('design.intro')}</p>
  <nav class="toc" aria-label={t('design.contents')}>
    {#each SECTIONS as s (s)}<a class="chip" href={`#design-${s}`} onclick={(e) => jump(e, s)}>{title(s)}</a>{/each}
  </nav>

  <section id="design-glass" class="glass-card" aria-labelledby="h-glass">
    <h3 id="h-glass">{title('glass')}</h3>
    <p class="note">{t('design.glass.note')}</p>
    {#snippet held(control: Snippet<[string]>)}
      <div class="row">
        {#each GLASS_STATES as s (s.key)}<figure>{@render control(s.style)}<figcaption>{t(s.key)}</figcaption></figure>{/each}
      </div>
    {/snippet}
    {#snippet bead(style: string)}<GlassBead label={t('design.bead')} {style}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.search} /></svg></GlassBead>{/snippet}
    {#snippet primary(style: string)}<button type="button" class="btn primary" {style}>{t('design.button.primary')}</button>{/snippet}
    {#snippet secondary(style: string)}<button type="button" class="btn" {style}>{t('design.button.secondary')}</button>{/snippet}
    {#snippet chip(style: string)}<button type="button" class="chip" aria-pressed="false" {style}>{t('design.chip')}</button>{/snippet}
    {#snippet segment(style: string)}<span class="seg"><button type="button" {style}>1</button><button type="button" aria-pressed="true">2</button></span>{/snippet}
    {#snippet key(style: string)}<button type="button" class="glass key" {style}>5</button>{/snippet}
    {@render held(bead)}
    {@render held(primary)}
    {@render held(secondary)}
    {@render held(chip)}
    {@render held(segment)}
    {@render held(key)}
  </section>

  <section id="design-bead" class="glass-card" aria-labelledby="h-bead">
    <h3 id="h-bead">{title('bead')}</h3>
    <div class="row">
      <figure><GlassBead label={t('design.state.rest')} data-rim=""><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.search} /></svg></GlassBead><figcaption>{t('design.state.rest')}</figcaption></figure>
      <figure><GlassBead label={t('design.state.selected')} pressed><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.menu} /></svg></GlassBead><figcaption>{t('design.state.selected')}</figcaption></figure>
      <figure><GlassBead label={t('design.state.disabled')} disabled><svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICON.back} /></svg></GlassBead><figcaption>{t('design.state.disabled')}</figcaption></figure>
    </div>
    <div class="icon-grid" aria-hidden="true">
      {#each Object.values(ICON) as path}
        <svg width="22" height="22" viewBox="0 0 24 24"><path d={path} /></svg>
      {/each}
    </div>
  </section>

  <section id="design-drop" class="glass-card" aria-labelledby="h-drop">
    <h3 id="h-drop">{title('drop')}</h3>
    <div class="row">
      <figure><DropDot concepts={['joy']} size={40} rim /><figcaption>{t('design.drop.one')}</figcaption></figure>
      <figure><DropDot concepts={['fear', 'hope']} size={40} seed={3} rim /><figcaption>{t('design.drop.mixed')}</figcaption></figure>
      <figure><FaceDrop concept="joy" size={40} rim /><figcaption>{t('design.drop.face')}</figcaption></figure>
    </div>
    <div class="drill-demo">
      <FeelingDrill aud="adult" size="panel" path={['sadness']} onpour={() => {}} />
      <p class="note">{t('design.drop.drill')}</p>
    </div>
    <p class="note">{t('design.rim')}</p>
  </section>

  <section id="design-grid" class="glass-card" aria-labelledby="h-grid">
    <h3 id="h-grid">{title('grid')}</h3>
    <p class="note">{t('design.grid.note')}</p>
    <div class="phone" data-testid="design-grid">
      <ul class="drop-grid" style:--cols="3">
        {#each basicIds('adult') as id (id)}
          <li class="cell" data-concept={id}>
            <DropDot concepts={[id]} size={dropSize(390)} rim />
            <span>{conceptLabel(id)}</span>
          </li>
        {/each}
      </ul>
    </div>
    <button type="button" class="btn" data-testid="design-card-open" onclick={() => (cardOpen = true)}>{t('design.grid.card')}</button>
    {#if cardOpen}<ConceptCard id="joy" onchoose={null} onclose={() => (cardOpen = false)} />{/if}
  </section>

  <section id="design-footer" class="glass-card" aria-labelledby="h-footer">
    <h3 id="h-footer">{title('footer')}</h3>
    <p class="note">{t('design.footer.note')}</p>
    {#each [false, true] as on (on)}
      <figure class="footer-row" data-testid="design-footer-{on ? 'on' : 'rest'}">
        {#each [TOGGLE_BEADS[0], TOGGLE_BEADS[1]] as b (b.id)}
          <GlassBead label={t(b.key)} data-rim="" pressed={on && b.id === 'journal'} aria-pressed={on && b.id === 'journal'}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={b.icon} /></svg>
          </GlassBead>
        {/each}
        <DropDot concepts={['joy']} size={56} rim />
        {#each [TOGGLE_BEADS[2], GAMES_BEAD] as b (b.key)}
          <GlassBead label={t(b.key)} data-rim="" pressed={on && b.key === 'nav.help'} aria-pressed={on && b.key === 'nav.help'}>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d={b.icon} /></svg>
          </GlassBead>
        {/each}
        <figcaption>{t(on ? 'design.state.selected' : 'design.state.rest')}</figcaption>
      </figure>
    {/each}
  </section>

  <section id="design-option" class="glass-card" aria-labelledby="h-option">
    <h3 id="h-option">{title('option')}</h3>
    <p class="note">{t('design.option.note')}</p>
    <div class="phone" data-testid="design-option">
      <ul class="drop-grid" style:--cols="3">
        {#each Array.from({ length: 10 }, (_, i) => i) as i (i)}
          <li class="cell">
            <OptionDrop index={i} icon={GAMES_BEAD.icon} label={String(i + 1)} size={dropSize(390)} pressed={i === 3} />
          </li>
        {/each}
      </ul>
    </div>
  </section>

  <section id="design-button"class="glass-card" aria-labelledby="h-button">
    <h3 id="h-button">{title('button')}</h3>
    <div class="row">
      <button type="button" class="btn primary">{t('design.button.primary')}</button>
      <button type="button" class="btn">{t('design.button.secondary')}</button>
      <button type="button" class="btn primary" disabled>{t('design.state.disabled')}</button>
      <button type="button" class="btn" disabled>{t('design.state.disabled')}</button>
    </div>
    <p>{t('design.button.linkBefore')} <a class="inline" href="#/help">{t('design.button.link')}</a>.</p>
  </section>

  <section id="design-chip" class="glass-card" aria-labelledby="h-chip">
    <h3 id="h-chip">{title('chip')}</h3>
    <div class="row">
      <button type="button" class="chip" aria-pressed="false">{t('design.state.rest')}</button>
      <button type="button" class="chip" aria-pressed="true">{t('design.state.selected')}</button>
      <button type="button" class="chip" disabled>{t('design.state.disabled')}</button>
    </div>
    <NeedChips bind:needs label={t('design.chip.group')} />
    <ChipGroup id="tone" options={['pleasant', 'unpleasant']} chosen={tone} ontoggle={(id) => (tone = toggleFilter(tone, id))} hint="filter.hint.several" />
  </section>

  <section id="design-tabs" class="glass-card" aria-labelledby="h-tabs">
    <h3 id="h-tabs">{title('tabs')}</h3>
    <div class="seg" role="tablist" aria-labelledby="h-tabs">
      {#each [1, 2, 3] as n, i (n)}
        <button type="button" role="tab" aria-selected={tab === i} onclick={() => (tab = i)}>{t('design.tabs.tab')} {n}</button>
      {/each}
    </div>
  </section>

  <section id="design-choice" class="glass-card" aria-labelledby="h-choice">
    <h3 id="h-choice">{title('choice')}</h3>
    <ChoicePanel label={t('settings.language')} searchLabel={t('settings.language.filter')} options={languageOptions()} value={[langSetting()]} summary={languageSummary()} onconfirm={pickLanguage} />
    <ChoicePanel
      label={t('design.choice.ring')}
      searchLabel={t('design.choice.search')}
      options={sample}
      value={picked}
      mode="ring"
      multiple
      summary={`${picked.length}`}
      onconfirm={(ids) => (picked = ids)}
      testid="choice-ring-demo"
    />
  </section>

  <section id="design-scale" class="glass-card" aria-labelledby="h-scale">
    <h3 id="h-scale">{title('scale')}</h3>
    <Scale bind:value={wordsSet} label={t('design.scale.example')} levels={energyWords} scale="design" />
    <Scale bind:value={wordsUnset} label={t('design.scale.example')} levels={energyWords} scale="design-unset" />
    <Scale bind:value={scale} label={t('design.scale.example')} ends={[t('design.scale.low'), t('design.scale.high')]} scale="design-ends" />
    <Scale bind:value={hours} label={t('design.scale.slider')} min={0} max={12} step={0.5} unset={-1} unsetText={t('bodypage.sleep.unset')} format={(v) => t('bodypage.hours').replace('{n}', String(v))} scale="slider" />
  </section>

  <section id="design-input" class="glass-card" aria-labelledby="h-input">
    <h3 id="h-input">{title('input')}</h3>
    <div class="col">
      <label>{t('design.input.text')}<input type="text" placeholder={t('design.input.placeholder')} /></label>
      <label>{t('design.input.search')}<input type="search" placeholder={t('design.input.placeholder')} /></label>
      <label>{t('design.state.disabled')}<input type="text" disabled value={t('design.state.disabled')} /></label>
      <label>{t('design.input.area')}<textarea rows="3"></textarea></label>
    </div>
  </section>

  <section id="design-inputconfirm" class="glass-card" aria-labelledby="h-inputconfirm">
    <h3 id="h-inputconfirm">{title('inputconfirm')}</h3>
    <div class="col">
      <ConfirmField bind:value={demoEmpty} label={t('design.inputconfirm.empty')} ready={demoEmpty.trim() !== ''} onconfirm={() => {}} testid="design-confirm-empty" />
      <ConfirmField bind:value={demoFilled} label={t('design.inputconfirm.filled')} ready={demoFilled.trim() !== ''} onconfirm={() => {}} testid="design-confirm-filled" />
      <form class="col" onsubmit={(e) => e.preventDefault()}>
        <label>{t('relayBackup.name')}<input type="text" autocomplete="off" bind:value={demoLogin} /></label>
        <ConfirmField bare bind:value={demoPass} type="password" label={t('relayBackup.password')} ready={demoLogin !== '' && demoPass !== ''} testid="design-confirm-pass" />
      </form>
    </div>
  </section>

  <section id="design-mixer" class="glass-card" aria-labelledby="h-mixer">
    <h3 id="h-mixer">{title('mixer')}</h3>
    <HuePicker paint={demoPaint} hue={demoHue} label={t('profiles.hue')} testid="design-mixer-open" onpick={(hue, paint) => { demoHue = hue; demoPaint = paint; }} />
  </section>

  <section id="design-toggle" class="glass-card" aria-labelledby="h-toggle">
    <h3 id="h-toggle">{title('toggle')}</h3>
    <div class="row">
      <figure><LiquidToggle checked={toggleOff} label={t('design.state.off')} onchange={(v) => (toggleOff = v)} /><figcaption>{t('design.state.off')}</figcaption></figure>
      <figure><LiquidToggle checked={toggleOn} label={t('design.state.on')} onchange={(v) => (toggleOn = v)} /><figcaption>{t('design.state.on')}</figcaption></figure>
      <figure><LiquidToggle checked label={t('design.state.disabled')} disabled onchange={() => {}} /><figcaption>{t('design.state.disabled')}</figcaption></figure>
    </div>
    <ToggleRow label={t('me.feature.faces')} hint={t('me.feature.faces.hint')} checked={demoFaces} onchange={(v) => (demoFaces = v)} />
  </section>

  <section id="design-card" aria-labelledby="h-card">
    <h3 id="h-card">{title('card')}</h3>
    <div class="glass-card"><p>{t('design.card.body')}</p></div>
  </section>

  <section id="design-sheet" class="glass-card" aria-labelledby="h-sheet">
    <h3 id="h-sheet">{title('sheet')}</h3>
    <button type="button" class="btn" data-testid="design-sheet-open" onclick={() => (sheetOpen = true)}>{t('design.sheet.open')}</button>
    {#if sheetOpen}
      <Sheet label={title('sheet')} onclose={() => (sheetOpen = false)}>
        <p>{t('design.sheet.body')}</p>
        <button type="button" class="btn primary" onclick={() => (sheetOpen = false)}>{t('design.sheet.close')}</button>
      </Sheet>
    {/if}
  </section>

  <section id="design-bodyspot" class="glass-card" aria-labelledby="h-bodyspot">
    <h3 id="h-bodyspot">{title('bodyspot')}</h3>
    <button type="button" class="btn" data-testid="design-bodyspot-open" onclick={() => (spotOpen = true)}>{t('design.bodyspot.open')}</button>
    {#if spotOpen}
      <BodySpotPanel
        title={t('bodymap.region.chest')}
        mark={spotMark}
        onchange={(m) => (spotMark = m)}
        onremove={() => (spotMark = newMark('chest'))}
        onclose={() => (spotOpen = false)}
      />
    {/if}
  </section>

  <section id="design-frame" class="glass-card" aria-labelledby="h-frame">
    <h3 id="h-frame">{title('frame')}</h3>
    <p>{t('design.frame.body')}</p>
  </section>

  <section id="design-toast" class="glass-card" aria-labelledby="h-toast">
    <h3 id="h-toast">{title('toast')}</h3>
    <button
      type="button"
      class="btn"
      onclick={() => showToast({ message: t('design.toast.message'), undo: { label: t('design.toast.undo'), run: () => {} } })}
      >{t('design.toast.show')}</button
    >
  </section>
</div>

<style>
  .icon-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, 22px);
    gap: 14px;
    margin-top: 20px;
    color: var(--icon);
  }
  .design {
    display: flex;
    flex-direction: column;
    gap: var(--s-4);
    margin: 0;
    padding: var(--s-4) var(--s-4) calc(var(--dock-top) + var(--s-5) + var(--safe-bottom));
  }
  /* The grid as on a 390 px phone: its page column inside the frame. */
  .phone {
    box-sizing: border-box;
    width: 390px;
    max-width: 100%;
    margin-block: var(--s-3);
    padding: 1rem var(--space);
    border: 1px solid var(--card-line);
    border-radius: 2rem;
  }
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.35rem;
    padding: 0.3rem 0;
    font-size: 14px;
    text-align: center;
  }
  .drill-demo {
    display: grid;
    gap: var(--s-2);
    max-width: 24rem;
    margin-block: var(--s-3);
  }
  .intro,
  .note {
    margin: 0;
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  .toc {
    display: flex;
    flex-wrap: wrap;
    gap: var(--s-2);
  }
  section {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
    scroll-margin-top: calc(var(--header-h) + var(--safe-top) + var(--s-3));
  }
  section p {
    margin: 0;
    font-size: var(--fs-body);
  }
  .footer-row {
    display: flex;
    flex-direction: row;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: var(--s-2);
    margin: 0;
  }
  .footer-row figcaption {
    flex-basis: 100%;
    text-align: center;
  }
  .row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--s-4);
  }
  .col {
    display: flex;
    flex-direction: column;
    gap: var(--s-3);
  }
  .col label {
    display: flex;
    flex-direction: column;
    gap: var(--s-1);
    font-size: var(--fs-meta);
    color: var(--text-dim);
  }
  figure {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: var(--s-1);
    margin: 0;
  }
  figcaption {
    font-size: var(--fs-label);
    color: var(--text-dim);
  }
</style>
