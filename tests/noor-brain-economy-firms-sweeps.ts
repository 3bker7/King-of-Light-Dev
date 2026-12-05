// Sweeping the numbers the firm layer authors, on the reference's own tape, so a reader can see what each one does.
//
// The point is not to find a setting that looks good. It is to show, for each authored number, how much of the result
// depends on it and in which direction, so that "authored" is a measurement rather than a disclaimer. The reference's
// thousand-year tape (tests/fixtures/kingdom-tape-b3.json.gz) is the world; only the layer's own options move.
//
// Run: npx tsx tests/noor-brain-economy-firms-sweeps.ts
import { readFileSync, writeFileSync, appendFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Layer, type Tape, type LayerOptions } from '../src/ai/noor-brain/economy/EconomyFirms';
import { benchmarks, leaderScores, dossier, survival, varianceShares } from '../src/ai/noor-brain/economy/EconomyFirmReport';

const tape: Tape = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/kingdom-tape-b3.json.gz', import.meta.url))).toString());
const END = tape.years;
const variants: [string, LayerOptions][] = [
  ['base (every authored number as registered)', {}],
  ['trait pull 0.15 (weak character)', { pull: 0.15 }],
  ['trait pull 0.70 (strong character)', { pull: 0.70 }],
  ['founders endowed at a quarter', { endow_scale: 0.25 }],
  ['no world market', { no_world_market: true }],
  ['labour choice on', { labour_choice: true }],
  ['placebo: every leader the average man', { neutral: true }],
  ['cohort capped at 250 firms', { max_firms: 250 }],
];
// rows are appended as each variant finishes, so a sweep cut short by the machine's time limit keeps what it measured
const header = '| variant | firms | last founded | alive at the end | survival at 10 y | survival at 25 y | years at the capital ceiling | from nothing | successions | firm share of the spread | leader beyond the firm |';
mkdirSync('/tmp/sweeps', { recursive: true });
const outPath = '/tmp/sweeps/SWEEPS.md';
const [, , fromArg] = process.argv;
const start = Number(fromArg ?? 0) || 0;
if (start === 0) writeFileSync(outPath, header + '\n|---|---|---|---|---|---|---|---|---|---|---|\n');
for (const [name, opts] of variants.slice(start)) {
  const t0 = Date.now();
  const L = new Layer(tape, opts).run();
  const bm = benchmarks(L);
  const index = L.firms.map((f) => dossier(f, leaderScores(L, bm), END).row);
  const sv = survival(L, END);
  const ft = L.firms.reduce((a, f) => a + f.leaders.length - 1, 0);
  const vs = varianceShares(L, bm);
  const line = (`| ${name} | ${index.length} | ${Math.max(...index.map((r) => Number(r.founded)))} | ${index.filter((r) => r.closed === '').length} | `
    + `${sv[10][0] === null ? 'n/a' : (sv[10][0] * 100).toFixed(1) + '%'} | ${sv[25][0] === null ? 'n/a' : (sv[25][0] * 100).toFixed(1) + '%'} | ${L.crowd_years} | `
    + `${index.filter((r) => r.started === 'from nothing').length} | ${ft} | ${(vs.firm_adj * 100).toFixed(1)}% | ${(vs.leader_beyond_firm_adj * 100).toFixed(1)}% |`);
  appendFileSync(outPath, line + '\n');
  console.log(`${name}: ${index.length} firms, ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
console.log(readFileSync(outPath, 'utf8'));
