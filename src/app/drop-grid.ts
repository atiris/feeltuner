/** The one size of a drop in a drop grid (`.drop-grid`, design-rules.md), CSS px, by viewport width. */
export const dropSize = (viewport: number): number => (viewport < 380 ? 68 : 76);
