import { featureOn } from './profile-state.svelte';
import { visibleTo } from '../domain/model';
import { hasText, t, type MessageKey } from './i18n.svelte';

/** A concept's name; with the simple vocabulary a feeling with a child's word uses it ("Yuck", not "Disgust"). */
export function conceptLabel(id: string, kid: boolean = featureOn('simpleVocab')): string {
  const kidLabel = `concept.${id}.kidLabel`;
  return t((kid && visibleTo(id, 'kid') && hasText(kidLabel) ? kidLabel : `concept.${id}.label`) as MessageKey);
}

/** A concept's short meaning; with the simple vocabulary every feeling it shows uses the child's words. */
export function conceptGloss(id: string, kid: boolean = featureOn('simpleVocab')): string {
  return t(`concept.${id}.${kid && visibleTo(id, 'kid') ? 'kid' : 'gloss'}` as MessageKey);
}
