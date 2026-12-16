import { model } from '../domain/model';
import { dock } from './dock-state.svelte';
import { t, type MessageKey } from './i18n.svelte';

/** A concept's name; in kid mode the core concepts use the child's word ("Yuck", not "Disgust"). */
export function conceptLabel(id: string, kid: boolean = dock.kids): string {
  const core = kid && model.concepts.some((c) => c.id === id && c.level === 'core');
  return t(`concept.${id}.${core ? 'kidLabel' : 'label'}` as MessageKey);
}

/** A concept's short meaning; in kid mode the core concepts use the child's words. */
export function conceptGloss(id: string, kid: boolean = dock.kids): string {
  const core = kid && model.concepts.some((c) => c.id === id && c.level === 'core');
  return t(`concept.${id}.${core ? 'kid' : 'gloss'}` as MessageKey);
}
