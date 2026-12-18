import { spotsOf, spotView } from '../domain/body-spots';
import { t, type MessageKey } from './i18n.svelte';

const msg = (key: string): string => t(key as MessageKey);

export const WHOLE = 'whole';

/** One spot id as the figure names it: "Stred brucha · spredu". */
export const idName = (id: string): string => `${msg(`bodypage.spot.${id.slice(id.indexOf('.') + 1)}`)} · ${msg(`bodypage.view.${spotView(id)}`)}`;

/** A mark's spot value as a name: its places joined, or the whole body. */
export const spotName = (spot: string): string =>
  spot === WHOLE
    ? t('bodypage.whole')
    : spotsOf(spot)
        .map((id) => msg(`bodypage.spot.${id.slice(id.indexOf('.') + 1)}`))
        .join(' + ') + ` · ${msg(`bodypage.view.${spotView(spotsOf(spot)[0] ?? '')}`)}`;
