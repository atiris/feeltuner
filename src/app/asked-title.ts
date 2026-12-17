import { ARTICLE_PREFIX, type RecoEvent } from '../domain/reco-log';

/** The title the "did it help" card names: an article offer's article, else the scenario's own words. */
export function askedTitle(
  ask: Pick<RecoEvent, 'scenarioId' | 'variant'>,
  articleTitle: (code: string) => string | undefined,
  scenarioTitle: (scenarioId: string, variant: RecoEvent['variant']) => string,
): string {
  if (!ask.scenarioId.startsWith(ARTICLE_PREFIX)) return scenarioTitle(ask.scenarioId, ask.variant);
  const code = ask.scenarioId.slice(ARTICLE_PREFIX.length);
  return articleTitle(code) ?? code;
}
