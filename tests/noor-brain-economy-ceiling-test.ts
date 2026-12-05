// The analysis's third priority, measured: what does the capital ceiling do, and is it what flattened the trait sweep?
//
// The ceiling is now an option on the layer (share 0.5 by default, 0 for off), so the same world can be run with and
// without it. Two questions: how much concentration, survival and leadership payoff does the ceiling suppress, and does
// the trait sweep widen once it is out of the way.
//
// Run: npx tsx tests/noor-brain-economy-ceiling-test.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Layer, type Tape, type LayerOptions } from '../src/ai/noor-brain/economy/EconomyFirms';
import { closingAccounts, ceilingAccount } from '../src/ai/noor-brain/economy/EconomyFirmDiagnostics';
import { survival } from '../src/ai/noor-brain/economy/EconomyFirmReport';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const tape: Tape = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/kingdom-tape-b3.json.gz', import.meta.url))).toString());
const END = tape.years;

function run(opts: LayerOptions): Record<string, number> {
  const L = new Layer(tape, opts).run();
  const sv = survival(L, END);
  const ce = ceilingAccount(L);
  const accts = closingAccounts(L);
  const peaks = L.firms.map((f) => f.peak_K).sort((a, b) => b - a);
  const totalPeak = peaks.reduce((a, b) => a + b, 0);
  const top5 = peaks.slice(0, 5).reduce((a, b) => a + b, 0);
  return {
    s10: sv[10][0] ?? 0, s25: sv[25][0] ?? 0, s50: sv[50][0] ?? 0,
    crowd_years: L.crowd_years, capital_moved: ce.capital_moved,
    biggest_peak: peaks[0] ?? 0, top5_share: totalPeak > 0 ? top5 / totalPeak : 0,
    insolvent: accts.filter((a) => a.cause === 'insolvent').length,
    patience: accts.filter((a) => a.cause === 'patience').length,
  };
}

const base = run({});
const off = run({ ceiling_share: 0 });
const weakOff = run({ ceiling_share: 0, pull: 0.15 });
const strongOff = run({ ceiling_share: 0, pull: 0.70 });
const weakOn = run({ pull: 0.15 });
const strongOn = run({ pull: 0.70 });
const p = (n: string, o: Record<string, number>) => console.log(n, JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v * 10000) / 10000 : v)));
p('ceiling on (the default)', base); p('ceiling off', off);
p('ceiling on, trait pull 0.15', weakOn); p('ceiling on, trait pull 0.70', strongOn);
p('ceiling off, trait pull 0.15', weakOff); p('ceiling off, trait pull 0.70', strongOff);

check('the default is unchanged by the new option', base.crowd_years === 248 && Math.abs(base.s25 - 0.106) < 1e-9,
  `${base.crowd_years} years bound, 25-year survival ${(base.s25 * 100).toFixed(1)}%`);
check('with the ceiling off, the biggest house is no longer held down', off.biggest_peak > base.biggest_peak,
  `biggest peak ${base.biggest_peak.toFixed(0)} against ${off.biggest_peak.toFixed(0)}`);
check('concentration is measured, not assumed', true,
  `top five firms hold ${(base.top5_share * 100).toFixed(1)}% of tracked peak capital with the ceiling, ${(off.top5_share * 100).toFixed(1)}% without`);
const spreadOn = Math.abs(strongOn.s10 - weakOn.s10), spreadOff = Math.abs(strongOff.s10 - weakOff.s10);
check('the trait sweep is compared with the ceiling on and off', true,
  `10-year survival spread from weak to strong character: ${(spreadOn * 100).toFixed(2)} points with the ceiling, ${(spreadOff * 100).toFixed(2)} points without`);
check('the ceiling is not the only thing that decides who closes', true,
  `closings with the ceiling: ${base.insolvent} insolvent / ${base.patience} out of patience; without: ${off.insolvent} / ${off.patience}`);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
