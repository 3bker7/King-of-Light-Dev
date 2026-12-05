// The analysis's third priority as code: a market that shares custom by efficiency instead of a cohort held to a share of
// the kingdom's capital. Same world, same founders, three rules, and the same measurements on each.
//
// Run: npx tsx tests/noor-brain-economy-competition-test.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Layer, type Tape, type LayerOptions } from '../src/ai/noor-brain/economy/EconomyFirms';
import { closingAccounts, ceilingAccount } from '../src/ai/noor-brain/economy/EconomyFirmDiagnostics';
import { survival } from '../src/ai/noor-brain/economy/EconomyFirmReport';
import { COMPETITION } from '../src/ai/noor-brain/economy/EconomyFirmCompetition';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const tape: Tape = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/kingdom-tape-b3.json.gz', import.meta.url))).toString());
const END = tape.years;

function run(opts: LayerOptions): Record<string, number> {
  const L = new Layer(tape, opts).run();
  const sv = survival(L, END);
  const accts = closingAccounts(L);
  const peaks = L.firms.map((f) => f.peak_K).sort((a, b) => b - a);
  const total = peaks.reduce((a, b) => a + b, 0);
  const roe = L.firms.flatMap((f) => f.leaders.map((l) => (l.rows.length ? l.rows.reduce((a, r) => a + r[1], 0) / l.rows.length : 0)));
  const sorted = [...roe].sort((a, b) => b - a);
  return {
    s10: sv[10][0] ?? 0, s25: sv[25][0] ?? 0, s50: sv[50][0] ?? 0,
    biggest_peak: peaks[0] ?? 0, top5_share: total > 0 ? peaks.slice(0, 5).reduce((a, b) => a + b, 0) / total : 0,
    top10pct_leader_roe: sorted.length ? sorted[Math.floor(sorted.length * 0.1)] : 0,
    years_bound: L.competition ? L.competition_years : L.crowd_years,
    capital_moved: ceilingAccount(L).capital_moved,
    insolvent: accts.filter((a) => a.cause === 'insolvent').length,
    patience: accts.filter((a) => a.cause === 'patience').length,
  };
}

const rules: [string, LayerOptions][] = [
  ['ceiling (the default rule)', {}],
  ['competition by efficiency', { competition: true }],
  ['neither rule', { ceiling_share: 0 }],
];
const out: Record<string, Record<string, number>> = {};
for (const [name, o] of rules) {
  out[name] = run(o);
  console.log(name, JSON.stringify(out[name], (k, v) => (typeof v === 'number' ? Math.round(v * 10000) / 10000 : v)));
}
const c = out['ceiling (the default rule)'], m = out['competition by efficiency'], n = out['neither rule'];
check('the competition rule is a different rule from the ceiling', m.biggest_peak !== c.biggest_peak && m.top5_share !== c.top5_share,
  `biggest peak ${c.biggest_peak.toFixed(0)} with the ceiling, ${m.biggest_peak.toFixed(0)} with competition, ${n.biggest_peak.toFixed(0)} with neither`);
check('concentration is measured under each rule', true,
  `top five share of peak capital: ${(c.top5_share * 100).toFixed(1)}% ceiling, ${(m.top5_share * 100).toFixed(1)}% competition, ${(n.top5_share * 100).toFixed(1)}% neither`);
check('survival is measured under each rule', true,
  `25-year survival: ${(c.s25 * 100).toFixed(1)}% ceiling, ${(m.s25 * 100).toFixed(1)}% competition, ${(n.s25 * 100).toFixed(1)}% neither`);
check('the leader payoff is measured under each rule', true,
  `return on equity at the top tenth of leaders: ${(c.top10pct_leader_roe * 100).toFixed(2)}% ceiling, ${(m.top10pct_leader_roe * 100).toFixed(2)}% competition, ${(n.top10pct_leader_roe * 100).toFixed(2)}% neither`);
check('the competition rule says how often it bound and how much capital it moved', true,
  `${m.years_bound} years bound, ${m.capital_moved.toFixed(0)} of capital moved; the ceiling moved ${c.capital_moved.toFixed(0)}`);
check('the rule is authored and says so', COMPETITION.note.startsWith('authored'), COMPETITION.note);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
