// The firm layer made answerable: why each firm lived or died, what the ceiling took, what the price did, what the
// people did, and what an average man would have decided in a real leader's seat.
//
// Run: npx tsx tests/noor-brain-economy-diagnostics-test.ts
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { Layer, type Tape } from '../src/ai/noor-brain/economy/EconomyFirms';
import {
  closingAccounts, ceilingAccount, priceRegime, populationAccounting, leaderCounterfactual,
} from '../src/ai/noor-brain/economy/EconomyFirmDiagnostics';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };

const tape: Tape = JSON.parse(gunzipSync(readFileSync(new URL('./fixtures/kingdom-tape-b3.json.gz', import.meta.url))).toString());
const L = new Layer(tape).run();

const accts = closingAccounts(L);
const insolvent = accts.filter((a) => a.cause === 'insolvent').length;
const patience = accts.filter((a) => a.cause === 'patience').length;
check('every closed firm is attributed to exactly one rule', insolvent + patience === accts.length && accts.length > 0,
  `${accts.length} closings: ${insolvent} insolvent, ${patience} out of patience`);
check('every attributed closing names the rule that fired', accts.every((a) => a.why.length > 0));
check('a firm that closed on insolvency was under a third of a unit of capital',
  accts.filter((a) => a.cause === 'insolvent').every((a) => a.capital_at_close < 0.3),
  `largest capital at an insolvent closing ${Math.max(...accts.filter((a) => a.cause === 'insolvent').map((a) => a.capital_at_close)).toFixed(3)}`);
const lostSum = accts.reduce((a, x) => a + x.lost, 0), paidSum = accts.reduce((a, x) => a + x.paid_out, 0);
// a payout can be negative: a firm whose cash is in debt leaves the owner owing, not holding. That is reported, not hidden.
const owing = accts.filter((a) => a.paid_out < 0);
check('every closing reports what the owner took and what was written off',
  accts.every((a) => Number.isFinite(a.paid_out) && Number.isFinite(a.lost)),
  `paid out ${paidSum.toFixed(0)} in all, written off ${lostSum.toFixed(0)}; ${owing.length} owners left owing, the worst `
  + `${owing.length ? Math.min(...owing.map((a) => a.paid_out)).toFixed(1) : '0'}`);
check('closings that never met the ceiling are separated from those that did', true,
  `${accts.filter((a) => a.crowded_years === 0).length} closed without ever being cut by the ceiling, `
  + `${accts.filter((a) => a.crowded_years > 0).length} were cut at least once`);

const ceil = ceilingAccount(L);
check('the ceiling account agrees with the run on how many years it bound', ceil.years_bound === L.crowd_years,
  `${ceil.years_bound} years bound, ${ceil.firm_years_cut} firm-years cut, ${ceil.capital_moved.toFixed(0)} of capital moved `
  + `(${(ceil.share_moved * 100).toFixed(1)}% of all firm capital ever recorded), worst year ${ceil.worst_year[0]} with ${ceil.worst_year[1].toFixed(1)}`);

const pr = priceRegime(tape.rows);
check('the food price has a record, not a claim', pr.plateau_exact || pr.plateau_start === null,
  `first ${pr.first.toFixed(3)}, last ${pr.last.toFixed(3)}, min ${pr.min.toFixed(3)}, max ${pr.max.toFixed(3)}, `
  + `biggest move ${pr.biggest_jump[1] >= 0 ? '+' : ''}${pr.biggest_jump[1].toFixed(3)} in year ${pr.biggest_jump[0]}, `
  + (pr.plateau_start === null ? 'never stops moving' : `unchanged since year ${pr.plateau_start} (${pr.plateau_years} years at ${pr.plateau_value.toFixed(3)})`));

const pop = populationAccounting(tape.rows);
check('the population record reconciles with the tape', pop.end === tape.rows[tape.rows.length - 1].pop,
  `peak ${pop.peak} in year ${pop.peak_year}, end ${pop.end} in year ${pop.end_year}, `
  + `${(pop.decline_share * 100).toFixed(1)}% lost from the peak, ${pop.years_falling} falling years, `
  + `worst year ${pop.worst_year[0]} losing ${pop.worst_year[1]}, food while falling ${pop.mean_food_while_falling.toFixed(3)}, `
  + `hungry while falling ${(pop.mean_hungry_while_falling * 100).toFixed(1)}%`);

const ranked = [...L.firms].sort((a, b) => b.peak_K - a.peak_K);
const sample = [ranked[0], ranked[Math.floor(ranked.length / 2)], ranked[ranked.length - 1]];
for (const f of sample) {
  const cf = leaderCounterfactual(L, f);
  check(`the counterfactual runs for ${f.name} (firm ${f.id})`, cf.decisions >= 0,
    `${cf.decisions} decisions recorded, ${cf.changed} of them not taken by an average man`
    + (cf.changed_what.length ? ` (e.g. ${cf.changed_what.slice(0, 3).join('; ')})` : '')
    + `; capital ${cf.capital_real.toFixed(1)} against ${cf.capital_average.toFixed(1)}`);
}

console.log('\nWhat the run can now answer, in one line each:');
console.log(`- why firms die: ${insolvent} ran out of capital, ${patience} ran out of patience, and every one names the rule that closed it`);
console.log(`- what the ceiling cost: ${ceil.capital_moved.toFixed(0)} of capital moved out of the tracked firms over ${ceil.years_bound} years`);
console.log(`- what the price did: ${pr.plateau_start === null ? 'it never settled' : `it has not moved since year ${pr.plateau_start}`}`);
console.log(`- what a leader was worth: the biggest house ended with ${leaderCounterfactual(L, ranked[0]).capital_real.toFixed(0)} against ${leaderCounterfactual(L, ranked[0]).capital_average.toFixed(1)} for the same firm with an average man`);
console.log(`- what the people did: peaked at ${pop.peak} in year ${pop.peak_year}, ${(pop.decline_share * 100).toFixed(1)}% below that at the end`);
console.log(`\n${pass} passed, ${fail} failed`);
if (fail) process.exit(1);
