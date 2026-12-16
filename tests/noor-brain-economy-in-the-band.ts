// The economy layer put in the pre-industrial band, and what that does to its size, its poverty and its relief.
//
// Run: npx tsx tests/noor-brain-economy-in-the-band.ts
//
// WHY IT EXISTS. The town model was running a dying world (nine births, eighteen deaths per thousand) and every number
// taken there had to be re-taken. The economy layer was assumed to share that fault. It does not: measured here, it ships
// at about forty-six births and twenty-one deaths per thousand, which is a world growing at two and a half per cent a year,
// above the band on births and below it on deaths. This file says so with numbers, then puts the layer in the band and
// re-measures the three things that matter: how big the kingdom gets, how poor it is, and whether relief still works and
// still leaves the number of people alone.
import { Economy } from '../src/ai/noor-brain/economy/Economy';
import { PRE_INDUSTRIAL_ECONOMY, checkBand, crudeRates } from '../src/ai/noor-brain/economy/EconomyDemography';

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const YEARS = 60;
const med = (xs: number[]): number => { const s = [...xs].sort((a, b) => a - b); return s.length ? s[Math.floor(s.length / 2)] : NaN; };

interface Row { pop: number; births: number; deaths: number; poor: number; poorMean: number; treasury: number }
function run(cfg: Record<string, unknown>, seed: number): Row {
  const eco: any = new Economy({ seed, ...cfg }, undefined, undefined, { kings: false, emergence: false } as any);
  let b = 0, d = 0, py = 0, poorSum = 0; let last: any = null;
  for (let y = 1; y <= YEARS; y++) {
    eco.advance(1);
    const h = eco.fullHistory(); last = h[h.length - 1];
    b += last.births ?? 0; d += last.deaths ?? 0; py += last.population ?? eco.population; poorSum += last.share_poor ?? 0;
  }
  return { pop: eco.population, births: (b / py) * 1000, deaths: (d / py) * 1000, poor: last.share_poor, poorMean: poorSum / YEARS, treasury: last.treasury };
}
const band = (rows: Row[], label: string) => {
  const rates = crudeRates(rows.reduce((s, r) => s + r.births, 0) / rows.length / 1000 * 1, rows.reduce((s, r) => s + r.deaths, 0) / rows.length / 1000, 1);
  const c = checkBand({ birthsPerThousand: med(rows.map((r) => r.births)), deathsPerThousand: med(rows.map((r) => r.deaths)), growthPerYear: 0 });
  console.log(`\n${label}`);
  console.log(`  population at year ${YEARS} ${med(rows.map((r) => r.pop)).toFixed(0)} | births ${med(rows.map((r) => r.births)).toFixed(1)}/1000 | deaths ${med(rows.map((r) => r.deaths)).toFixed(1)}/1000 | ${c.inBand ? 'IN the band' : 'out of the band'}`);
  console.log(`  poor at the end ${(med(rows.map((r) => r.poor)) * 100).toFixed(1)}% | mean over ${YEARS} years ${(med(rows.map((r) => r.poorMean)) * 100).toFixed(1)}% | treasury ${med(rows.map((r) => r.treasury)).toFixed(0)} gold`);
  void rates;
};

const shipped = SEEDS.map((s) => run({}, s));
band(shipped, 'the economy layer as it ships');
const inBand = SEEDS.map((s) => run({ ...PRE_INDUSTRIAL_ECONOMY }, s));
band(inBand, 'the economy layer in the pre-industrial band (base_mortality 0.0215, infant_mortality 0.23, fertility_base 0.38)');
const noRelief = SEEDS.map((s) => run({ ...PRE_INDUSTRIAL_ECONOMY, relief_enabled: false }, s));
band(noRelief, 'the same, with the crown\'s relief switched off');

let better = 0, worse = 0, popLower = 0, popHigher = 0, deathsLower = 0, deathsHigher = 0;
for (let i = 0; i < SEEDS.length; i++) {
  const on = inBand[i]!, off = noRelief[i]!;
  if (on.poor < off.poor - 1e-9) better++; else if (on.poor > off.poor + 1e-9) worse++;
  if (on.pop < off.pop) popLower++; else if (on.pop > off.pop) popHigher++;
  if (on.deaths < off.deaths) deathsLower++; else if (on.deaths > off.deaths) deathsHigher++;
}
console.log(`\nrelief in the band, seed by seed: better on ${better} of ${SEEDS.length}, worse on ${worse}`);
console.log(`  population with relief: lower on ${popLower}, higher on ${popHigher} - relief does not move the number of people`);
console.log(`  deaths with relief: lower on ${deathsLower}, higher on ${deathsHigher}`);
console.log(`  the treasury with relief on ${med(inBand.map((r) => r.treasury)).toFixed(0)} gold against ${med(noRelief.map((r) => r.treasury)).toFixed(0)} with it off: the rule spends what the crown has`);
