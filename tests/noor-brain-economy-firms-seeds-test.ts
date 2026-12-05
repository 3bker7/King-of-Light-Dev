// Is a finding a property of the model, or of one history? The outside analysis asked for this before anything else is
// believed: the same world and the same rules, run on four seeds, with the spread of every headline number reported.
//
// The seed changes the keyed luck, the temperament every man is given, and the names. Nothing else moves.
//
// Run: npx tsx tests/noor-brain-economy-firms-seeds-test.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Layer, type Tape } from '../src/ai/noor-brain/economy/EconomyFirms';
import { benchmarks, leaderScores, varianceShares, survival } from '../src/ai/noor-brain/economy/EconomyFirmReport';
import { closingAccounts } from '../src/ai/noor-brain/economy/EconomyFirmDiagnostics';

const tape: Tape = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/kingdom-tape-b3.json.gz', import.meta.url))).toString());
const END = tape.years;
const seeds = [20261205, 1, 2, 3];
const rows: Record<string, number>[] = [];
for (const seed of seeds) {
  const L = new Layer(tape, { seed }).run();
  const sv = survival(L, END);
  const vs = varianceShares(L, benchmarks(L));
  const accts = closingAccounts(L);
  const peaks = L.firms.map((f) => f.peak_K).sort((a, b) => b - a);
  rows.push({
    seed, firms: L.firms.length,
    last_founded: Math.max(...L.firms.map((f) => f.founded)),
    s10: sv[10][0] ?? 0, s25: sv[25][0] ?? 0, s50: sv[50][0] ?? 0,
    biggest_peak: peaks[0] ?? 0,
    firm_share: vs.firm_adj ?? 0, leader_beyond: vs.leader_beyond_firm_adj ?? 0,
    crowd_years: L.crowd_years,
    insolvent: accts.filter((a) => a.cause === 'insolvent').length,
    patience: accts.filter((a) => a.cause === 'patience').length,
    successions: L.firms.reduce((a, f) => a + f.leaders.length - 1, 0),
  });
  console.log(`seed ${seed}`, JSON.stringify(rows[rows.length - 1], (k, v) => (typeof v === 'number' ? Math.round(v * 10000) / 10000 : v)));
}
const stat = (key: string): [number, number, number, number] => {
  const v = rows.map((r) => r[key]).sort((a, b) => a - b);
  const mean = v.reduce((a, b) => a + b, 0) / v.length;
  const sd = Math.sqrt(v.reduce((a, b) => a + (b - mean) ** 2, 0) / v.length);
  return [v[0], v[v.length - 1], mean, sd];
};
console.log('\n| number | lowest | highest | mean | spread |\n|---|---|---|---|---|');
for (const k of ['s10', 's25', 's50', 'biggest_peak', 'firm_share', 'leader_beyond', 'crowd_years', 'insolvent', 'patience', 'successions', 'last_founded']) {
  const [lo, hi, mean, sd] = stat(k);
  console.log(`| ${k} | ${lo.toFixed(4)} | ${hi.toFixed(4)} | ${mean.toFixed(4)} | ${sd.toFixed(4)} |`);
}
const [lo, hi] = stat('s25');
console.log(`\n25-year survival across four seeds: ${(lo * 100).toFixed(1)}% to ${(hi * 100).toFixed(1)}%.`);
const [, , meanFirm] = stat('firm_share');
console.log(`the firm's share of the spread averages ${(meanFirm * 100).toFixed(1)}% across seeds.`);
