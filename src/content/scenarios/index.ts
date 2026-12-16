import type { Scenario } from '../../domain/model';

/** Every scenario file of this folder, bundled with the app (`<id>.json`, the id is the file name). */
const files = import.meta.glob('./*.json', { eager: true, import: 'default' }) as Record<string, Scenario>;

/** The file names beside the scenarios they hold, for the schema test. */
export const scenarioPaths: readonly string[] = Object.keys(files).sort();

export const scenarioFiles: Scenario[] = scenarioPaths.map((p) => files[p]!);
