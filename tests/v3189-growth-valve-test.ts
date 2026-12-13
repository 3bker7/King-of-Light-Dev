// V3.189: arrival-queue growth valve REJECTED by measurement —
// preventive pin so it is not retried blind.
//
// Hypothesis: seed42 welfare wallet poverty 45.83% (11/24) with
// income poverty 4.17% looked like arrival-wave purse dilution:
// arrivals materialise daily, labour matching seats them later, so
// one vacant seat could attract a fresh +2 wave daily. Fix tried:
// growth only while vacant seats exceed the jobless-adult queue
// (all jobless adults, then recent arrivals only).
//
// Measured (12 months, welfare/no-tax):
// - All-jobless queue: seed42 welfare employment 95.83% -> 46.67%,
//   income poverty 4.17% -> 53.33%. Strangled founding. Rejected.
// - Recent-arrival queue (CV this/last month): seed42 welfare
//   wallet poverty 45.83% -> 35.29% but employment 95.83% ->
//   88.24%, income poverty 4.17% -> 11.76%; seed11 wallet poverty
//   13.33%/19.05% -> 41.67%/40.00%, certificate 40/43 -> 38/43.
//   Slower growth starves private founding; the purse dilution is
//   the price of the founder/worker inflow that later pays wages.
//   Rejected and reverted in full.
//
// The shipped valve stays: satisfaction + housing capacity + one
// real vacant seat. Seed42 arrival-purse root remains open; next
// candidates are owner liquidity months 10-12 and allowance cap
// diagnosis, NOT growth throttling.
import { readFileSync } from 'node:fs';
let pass = 0, fail = 0;
const check = (n: string, ok: boolean) => { if (ok) { pass++; console.log('ok -', n); } else { fail++; console.log('FAIL -', n); } };
const src = readFileSync(new URL('../src/game/people.ts', import.meta.url), 'utf8');
check('growth valve: satisfaction + housing + vacant seat',
  src.includes('preGrowthEval.satisfaction >= GROWTH_SATISFACTION_MIN') &&
  src.includes('capacity > population') &&
  src.includes('employedAdults < jobSeats'));
check('no job-queue term in growth valve (rejected V3.189)',
  !src.includes('jobQueueAdults'));
check('growth step unchanged', src.includes('nextPopulation = population + POPULATION_CHANGE_STEP'));
console.log(`v3189-growth-valve: ${pass} pass, ${fail} fail`);
if (fail) process.exit(1);
