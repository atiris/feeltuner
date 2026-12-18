import { visibleTo } from '../domain/model';
import { dock } from './dock-state.svelte';
import { hasText, t, type MessageKey } from './i18n.svelte';

/** A concept's name; in kid mode a feeling with a child's word uses it ("Yuck", not "Disgust"). */
export function conceptLabel(id: string, kid: boolean = dock.kids): string {
  const kidLabel = `concept.${id}.kidLabel`;
  return t((kid && visibleTo(id, 'kid') && hasText(kidLabel) ? kidLabel : `concept.${id}.label`) as MessageKey);
}

/** A concept's short meaning; in kid mode every feeling a child sees uses the child's words. */
export function conceptGloss(id: string, kid: boolean = dock.kids): string {
  return t(`concept.${id}.${kid && visibleTo(id, 'kid') ? 'kid' : 'gloss'}` as MessageKey);
}
