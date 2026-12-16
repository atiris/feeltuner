// Git merge driver for the flat locale catalogs (src/content/locales/*.json), so plans
// running side by side can add keys to the same catalog without a text conflict.
// Registered by .gitattributes (merge=locale-json) and, per clone:
//   git config merge.locale-json.driver "node scripts/merge-locale.mjs %O %A %B"
// Merges key by key and writes the result to %A; the same key changed differently on
// both sides (or a file that does not parse) exits 1, which git reports as a conflict.
import { readFileSync, writeFileSync } from 'node:fs';

const [basePath, oursPath, theirsPath] = process.argv.slice(2);

function read(path) {
  const value = JSON.parse(readFileSync(path, 'utf8') || '{}');
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error(`${path}: not a flat object`);
  return value;
}

let base, ours, theirs;
try {
  [base, ours, theirs] = [read(basePath), read(oursPath), read(theirsPath)];
} catch (error) {
  console.error(`merge-locale: ${error.message}`);
  process.exit(1);
}

const has = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const conflicts = [];
/** The merged value of one key, or undefined when the key is gone. */
function pick(key) {
  const o = has(base, key) ? base[key] : undefined;
  const a = has(ours, key) ? ours[key] : undefined;
  const b = has(theirs, key) ? theirs[key] : undefined;
  if (a === b || b === o) return a;
  if (a === o) return b;
  conflicts.push(key);
  return a;
}

// Ours keeps its order; a key only theirs added goes right after its predecessor in theirs
const merged = [];
for (const key of Object.keys(ours)) {
  const value = pick(key);
  if (value !== undefined) merged.push([key, value]);
}
let previous = null;
for (const key of Object.keys(theirs)) {
  if (!has(ours, key)) {
    const value = pick(key);
    if (value !== undefined) {
      const at = previous === null ? 0 : merged.findIndex(([k]) => k === previous) + 1;
      merged.splice(at > 0 ? at : previous === null ? 0 : merged.length, 0, [key, value]);
    }
  }
  if (merged.some(([k]) => k === key)) previous = key;
}

if (conflicts.length) {
  console.error(`merge-locale: changed on both sides: ${conflicts.join(', ')}`);
  process.exit(1);
}
writeFileSync(oursPath, `${JSON.stringify(Object.fromEntries(merged), null, 2)}\n`);
