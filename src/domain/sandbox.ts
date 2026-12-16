import { blendOf } from './entry';
import { model as defaultModel, type Blend, type Model } from './model';

/** What a blend of two or three feelings means: its curated pairs, else just the feelings held together. */
export interface BlendCard {
  concepts: string[];
  curated: Blend[];
}

export function blendCard(concepts: readonly string[], m: Model = defaultModel): BlendCard {
  const ids = [...new Set(concepts)];
  const curated: Blend[] = [];
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      const b = blendOf(ids[i]!, ids[j]!, m);
      if (b) curated.push(b);
    }
  }
  return { concepts: ids, curated };
}
