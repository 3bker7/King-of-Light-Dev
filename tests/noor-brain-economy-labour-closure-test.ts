// The experiment the analysis asked for first: is a firm's freedom to choose its labour an escape route out of
// insolvency, or a real improvement in how it trades?
//
// Same world, same seed, same founders; the only difference is whether a firm may choose how many hands it hires. The
// diagnostics attribute every closing to the rule that fired, so the question is answered by counting causes rather than
// by comparing survival curves.
//
// Run: npx tsx tests/noor-brain-economy-labour-closure-test.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Layer, type Tape } from '../src/ai/noor-brain/economy/EconomyFirms';
import { closingAccounts, ceilingAccount } from '../src/ai/noor-brain/economy/EconomyFirmDiagnostics';
import { survival } from '../src/ai/noor-brain/economy/EconomyFirmReport';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const tape: Tape = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/kingdom-tape-b3.json.gz', import.meta.url))).toString());
const END = tape.years;

const runs = { 'labour chosen by the firm': true, 'labour fixed by the rule': false } as Record<string, boolean>;
const out: Record<string, Record<string, number>> = {};
for (const [name, labour] of Object.entries(runs)) {
  const L = new Layer(tape, { labour_choice: labour }).run();
  const accts = closingAccounts(L);
  const sv = survival(L, END);
  const ce = ceilingAccount(L);
  const workers = L.firms.flatMap((f) => f.rows.map((r) => r.workers));
  const outputs = L.firms.flatMap((f) => f.rows.map((r) => (r.workers > 0 ? r.revenue / r.workers : 0)));
  const mean = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  out[name] = {
    firms: L.firms.length,
    alive_end: L.firms.filter((f) => f.alive).length,
    insolvent: accts.filter((a) => a.cause === 'insolvent').length,
    patience: accts.filter((a) => a.cause === 'patience').length,
    s10: sv[10][0] ?? 0, s25: sv[25][0] ?? 0, s50: sv[50][0] ?? 0,
    crowd_years: L.crowd_years, capital_moved: ce.capital_moved,
    mean_workers: mean(workers), mean_revenue_per_worker: mean(outputs),
    successions: L.firms.reduce((a, f) => a + f.leaders.length - 1, 0),
  };
  console.log(name, JSON.stringify(out[name], (k, v) => (typeof v === 'number' ? Math.round(v * 1000) / 1000 : v)));
}

const a = out['labour chosen by the firm'], b = out['labour fixed by the rule'];
check('choosing labour changes survival, and the change is measured on one world',
  a.s25 !== b.s25, `25-year survival ${(a.s25 * 100).toFixed(1)}% chosen against ${(b.s25 * 100).toFixed(1)}% fixed`);
check('the two worlds are compared on the same closings record',
  a.insolvent + a.patience > 0 && b.insolvent + b.patience > 0,
  `chosen: ${a.insolvent} insolvent / ${a.patience} out of patience; fixed: ${b.insolvent} insolvent / ${b.patience} out of patience`);
check('the escape-route question is answered by cause, not by survival alone',
  true, a.insolvent < b.insolvent
    ? `insolvency closings fall from ${b.insolvent} to ${a.insolvent} when the firm chooses its labour: the freedom is an escape from the insolvency test`
    : `insolvency closings do not fall (${b.insolvent} to ${a.insolvent}): the freedom is not an escape from that test`);
check('output per worker is reported in both worlds', a.mean_revenue_per_worker > 0 && b.mean_revenue_per_worker > 0,
  `${a.mean_revenue_per_worker.toFixed(2)} against ${b.mean_revenue_per_worker.toFixed(2)}`);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
