import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { env, pipeline, type TextGenerationPipeline } from '@huggingface/transformers';
import { it } from 'vitest';
import { MODEL_DTYPE, MODEL_ID, MODEL_REVISION } from '../src/ai/local-model';
import type { ModelPrompt } from '../src/ai/prompt';
import { suggestSupport } from '../src/ai/suggest';
import { model } from '../src/domain/model';
import { fixtureInput, suggestScenarios } from '../src/domain/support';

/**
 * Dev-only scenario evaluation (`npm run eval:scenarios`): every scenario fixture goes
 * through the rule engine and through the pinned local model on CPU, by the app's own
 * path (`suggestSupport`: same options, prompt and validation). Offline after the first
 * model download into `.eval/models/`. `EVAL_ONLY=a,b` limits the scenarios,
 * `EVAL_MAX=n` the fixtures.
 */

const OUT = resolve('.eval');
const NOW = new Date(2026, 11, 16, 12).getTime();
/** No timeout of the app's kind here: a CPU answer may take long, it is still scored. */
const NO_TIMEOUT = 10 * 60_000;
/** Same generation as src/ai/worker.ts: greedy decoding (temperature 0, so no seed matters). */
const GENERATION = { max_new_tokens: 160, do_sample: false, tokenizer_encode_kwargs: { enable_thinking: false } };
/** As in src/ai/worker.ts: Qwen3 may still open with a thinking block. */
const THINK = /^\s*<think>[\s\S]*?<\/think>\s*/;

type Outcome = 'valid' | 'invalid' | 'skipped';

interface FixtureResult {
  scenario: string;
  fixture: string;
  kind: 'must' | 'mustNot';
  rules: string[];
  model: string[];
  outcome: Outcome;
  raw?: string;
  ms: number;
}

interface Score {
  must: number;
  top1: number;
  top3: number;
  mustNot: number;
  /** mustNot fixtures where the scenario still showed in the top 3. */
  falsePicks: number;
}

const pct = (n: number, of: number): string => (of ? `${Math.round((100 * n) / of)}%` : '-');
const orNone = (lines: string[]): string[] => (lines.length ? lines : ['None.']);

async function loadModel(): Promise<{ gen: TextGenerationPipeline; dtype: string; note: string }> {
  env.allowLocalModels = false;
  env.cacheDir = resolve(OUT, 'models');
  const load = (dtype: 'q4f16' | 'q4') =>
    pipeline('text-generation', MODEL_ID, { device: 'cpu', dtype, revision: MODEL_REVISION }) as Promise<TextGenerationPipeline>;
  try {
    const gen = await load(MODEL_DTYPE);
    await gen('ok', { max_new_tokens: 1 });
    return { gen, dtype: MODEL_DTYPE, note: '' };
  } catch (e) {
    const why = e instanceof Error ? e.message.split('\n')[0] : String(e);
    return { gen: await load('q4'), dtype: 'q4', note: `${MODEL_DTYPE} did not run on CPU (${why}); this run uses q4.` };
  }
}

function score(results: FixtureResult[], engine: 'rules' | 'model'): Score {
  const s: Score = { must: 0, top1: 0, top3: 0, mustNot: 0, falsePicks: 0 };
  for (const r of results) {
    const picked = r[engine];
    if (r.kind === 'must') {
      s.must++;
      if (picked[0] === r.scenario) s.top1++;
      if (picked.includes(r.scenario)) s.top3++;
    } else {
      s.mustNot++;
      if (picked.includes(r.scenario)) s.falsePicks++;
    }
  }
  return s;
}

function confusion(results: FixtureResult[], engine: 'rules' | 'model'): Record<string, number> {
  const pairs: Record<string, number> = {};
  for (const r of results) {
    if (r.kind !== 'must' || r[engine][0] === r.scenario) continue;
    const key = `${r.scenario} -> ${r[engine][0] ?? '(none)'}`;
    pairs[key] = (pairs[key] ?? 0) + 1;
  }
  return Object.fromEntries(Object.entries(pairs).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])));
}

function markdown(report: ReturnType<typeof buildReport>): string {
  const line = (cells: (string | number)[]) => `| ${cells.join(' | ')} |`;
  const total = (e: 'rules' | 'model') => report.total[e];
  const out = [
    '# Scenario evaluation',
    '',
    `Model ${MODEL_ID}@${MODEL_REVISION.slice(0, 8)}, dtype ${report.dtype}, CPU, greedy decoding (temperature 0).`,
    ...(report.note ? ['', `**Note:** ${report.note}`] : []),
    '',
    `Run ${report.date}: ${report.fixtures} fixtures, load ${(report.loadMs / 1000).toFixed(1)} s, ` +
      `run ${(report.runMs / 1000).toFixed(1)} s (${(report.runMs / Math.max(report.fixtures, 1) / 1000).toFixed(1)} s per fixture). ` +
      `Model answers: ${report.outcomes.valid} valid, ${report.outcomes.invalid} invalid (counted as a miss), ` +
      `${report.outcomes.skipped} not asked (safety or no backed option; scored as the rules answer the app shows).`,
    '',
    line(['engine', 'top 1', 'top 3', 'false picks (mustNot)']),
    line(['---', '---', '---', '---']),
    ...(['rules', 'model'] as const).map((e) =>
      line([e, pct(total(e).top1, total(e).must), pct(total(e).top3, total(e).must), `${total(e).falsePicks}/${total(e).mustNot}`]),
    ),
    '',
    '## Per scenario',
    '',
    line(['scenario', 'must', 'rules top 1', 'rules top 3', 'model top 1', 'model top 3', 'false picks rules/model']),
    line(['---', '---', '---', '---', '---', '---', '---']),
    ...report.scenarios.map((s) =>
      line([
        s.id,
        s.rules.must,
        pct(s.rules.top1, s.rules.must),
        pct(s.rules.top3, s.rules.must),
        pct(s.model.top1, s.model.must),
        pct(s.model.top3, s.model.must),
        `${s.rules.falsePicks}/${s.model.falsePicks} of ${s.rules.mustNot}`,
      ]),
    ),
    '',
    '## Confusion (intended -> picked first instead)',
    '',
    ...(['rules', 'model'] as const).flatMap((e) => [
      `### ${e}`,
      '',
      ...orNone(Object.entries(report.confusion[e]).map(([pair, n]) => `- ${pair}${n > 1 ? ` (${n})` : ''}`)),
      '',
    ]),
    '## Invalid model outputs',
    '',
    ...orNone(
      report.results
        .filter((r) => r.outcome === 'invalid')
        .map((r) => `- ${r.scenario} "${r.fixture}": \`${(r.raw ?? '').replace(/\s+/g, ' ').slice(0, 200)}\``),
    ),
    '',
  ];
  return out.join('\n');
}

function buildReport(results: FixtureResult[], meta: { dtype: string; note: string; loadMs: number; runMs: number }) {
  const ids = [...new Set(results.map((r) => r.scenario))];
  const outcomes: Record<Outcome, number> = { valid: 0, invalid: 0, skipped: 0 };
  for (const r of results) outcomes[r.outcome]++;
  return {
    date: new Date().toISOString(),
    model: { id: MODEL_ID, revision: MODEL_REVISION },
    ...meta,
    fixtures: results.length,
    outcomes,
    total: { rules: score(results, 'rules'), model: score(results, 'model') },
    scenarios: ids.map((id) => {
      const own = results.filter((r) => r.scenario === id);
      return { id, rules: score(own, 'rules'), model: score(own, 'model') };
    }),
    confusion: { rules: confusion(results, 'rules'), model: confusion(results, 'model') },
    results,
  };
}

it('evaluates the scenario fixtures against the local model', async () => {
  const only = process.env.EVAL_ONLY?.split(',').map((s) => s.trim()).filter(Boolean);
  const max = Number(process.env.EVAL_MAX) || Infinity;
  const cases = model.scenarios
    .filter((s) => !only?.length || only.includes(s.id))
    .flatMap((s) => [
      ...s.fixtures.must.map((fx) => ({ s, fx, kind: 'must' as const })),
      ...s.fixtures.mustNot.map((fx) => ({ s, fx, kind: 'mustNot' as const })),
    ])
    .slice(0, max);
  if (!cases.length) throw new Error(`no fixtures for EVAL_ONLY=${process.env.EVAL_ONLY ?? ''}`);

  mkdirSync(OUT, { recursive: true });
  const loadStart = Date.now();
  const { gen, dtype, note } = await loadModel();
  const loadMs = Date.now() - loadStart;

  const results: FixtureResult[] = [];
  const runStart = Date.now();
  for (const { s, fx, kind } of cases) {
    const input = fixtureInput(fx, s.for, NOW);
    let raw: string | undefined;
    const ask = async (prompt: ModelPrompt): Promise<string> => {
      const out = await gen(
        [
          { role: 'system', content: prompt.system },
          { role: 'user', content: prompt.user },
        ],
        GENERATION,
      );
      const message = (out as { generated_text: { content: string }[] }[])[0]?.generated_text.at(-1)?.content ?? '';
      raw = message.replace(THINK, '');
      return raw;
    };
    const start = Date.now();
    const rules = suggestScenarios(input).scenarioIds;
    const shown = await suggestSupport(input, ask, NOW, NO_TIMEOUT);
    const outcome: Outcome = shown.engine === 'model' ? 'valid' : raw === undefined ? 'skipped' : 'invalid';
    results.push({
      scenario: s.id,
      fixture: fx.name,
      kind,
      rules,
      model: outcome === 'invalid' ? [] : shown.scenarioIds,
      outcome,
      ...(outcome === 'invalid' ? { raw } : {}),
      ms: Date.now() - start,
    });
    process.stderr.write(`${results.length}/${cases.length} ${s.id} ${kind} "${fx.name}": ${outcome} [${shown.scenarioIds.join(', ')}]\n`);
  }

  const report = buildReport(results, { dtype, note, loadMs, runMs: Date.now() - runStart });
  writeFileSync(resolve(OUT, 'scenario-report.json'), JSON.stringify(report, null, 2));
  writeFileSync(resolve(OUT, 'scenario-report.md'), markdown(report));
  const t = report.total;
  console.log(
    `rules top1 ${pct(t.rules.top1, t.rules.must)} top3 ${pct(t.rules.top3, t.rules.must)} | ` +
      `model top1 ${pct(t.model.top1, t.model.must)} top3 ${pct(t.model.top3, t.model.must)} -> .eval/scenario-report.md`,
  );
});
