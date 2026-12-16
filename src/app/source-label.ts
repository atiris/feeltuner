import { KID_SOURCE_TAGS, isOwnTag, ownTagName, type SourceTag } from '../domain/sources';
import { t, type MessageKey } from './i18n.svelte';

/** The words of a source tag: an own tag is its name, a kid sees the kid text of the short set. */
export function sourceLabel(tag: string, kids: boolean): string {
  if (isOwnTag(tag)) return ownTagName(tag);
  const kid = kids && KID_SOURCE_TAGS.includes(tag as SourceTag);
  return t(`source.${kid ? 'kid.' : ''}${tag}` as MessageKey);
}
