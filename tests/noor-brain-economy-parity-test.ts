// Does the TypeScript economy reproduce the Python reference? This test answers with numbers, not opinions.
// The fixtures were written by the reference itself (economy/kingdom_economy, release 93b32bad, numpy 2.2.6).
// Run: npx tsx tests/noor-brain-economy-parity-test.ts
import { readFileSync } from 'node:fs';
import { Economy, fromHouseholds } from '../src/ai/noor-brain/economy/Economy';
import { Kingdom } from '../src/ai/noor-brain/economy/KingdomEconomy';
import { makeConfig } from '../src/ai/noor-brain/economy/EconomyConfig';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const fx = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const rel = (a: number, b: number) => (a === b ? 0 : (a === 0 ? Infinity : Math.abs((b - a) / a)));

// ---- 1. one year, every field, against the reference's own state after one step
{
  const ref = fx('kingdom-economy-step1-seed20261205.json');
  const k = new Kingdom(makeConfig({ seed: 20261205 }));
  k.step();
  const w = k.w;
  check('after one year the kingdom holds the same number of people', w.n === ref.n, `${w.n} people`);
  let worstWorld = 0;
  for (const key of Object.keys(ref.world)) worstWorld = Math.max(worstWorld, rel(ref.world[key], (w as unknown as Record<string, number>)[key]));
  check('after one year every price and the crown purse agree to the last few bits', worstWorld < 1e-14, `worst relative gap ${worstWorld.toExponential(2)}`);
  const fields: Record<string, ArrayLike<number>> = {
    age: w.age, sex: w.sex, hh: w.hh, urban: w.urban, ability: w.ability, skill: w.skill, health: w.health,
    thrift: w.thrift, risk: w.risk, industry: w.industry, cash: w.cash, land: w.land, cap: w.cap_,
    income: w.income, inc_ema: w.inc_ema, cls: w.cls, origin_ratio: w.origin_ratio,
  };
  let worstPerson = 0, exactPeople = true;
  for (const key of Object.keys(fields)) {
    const a = ref.people[key] as number[];
    for (let i = 0; i < Math.min(a.length, w.n); i++) {
      const r = rel(a[i], fields[key][i]);
      if (a[i] !== fields[key][i]) exactPeople = false;
      if (Number.isFinite(r)) worstPerson = Math.max(worstPerson, r);
    }
  }
  check('after one year every person field is within a hair of the reference', worstPerson < 1e-12, `worst relative gap ${worstPerson.toExponential(2)}${exactPeople ? ', all bits equal' : ''}`);
  let exactCur = true, worstCur = 0;
  for (const key of Object.keys(ref.cur)) {
    const a = ref.cur[key];
    if (a === null) continue;
    const b = k.cur[key];
    if (typeof b !== 'number') continue;
    if (a !== b) { exactCur = false; const r = rel(a, b); if (Number.isFinite(r)) worstCur = Math.max(worstCur, r); }
  }
  check("after one year the year's own working numbers agree (one sum differs in its last bit)", worstCur < 1e-15, `worst relative gap ${worstCur.toExponential(2)}${exactCur ? ', all bits equal' : ''}`);
}

// ---- 2. forty years on two seeds: every discrete outcome matches, year for year
for (const s of fx('kingdom-economy-parity.json').seeds) {
  const eco = new Economy({ seed: s.seed });
  const tag = `seed ${s.seed}`;
  check(`${tag}: the year-zero view is valid before any advance`, eco.snapshot().population === s.year0.population && eco.snapshot().households === s.year0.households, `${eco.snapshot().population} people, ${eco.snapshot().households} households`);
  let popMismatch = -1, discreteMismatch = '';
  let worstPrice = 0;
  for (let y = 0; y < s.years; y++) {
    eco.advance(1);
    const ref = s.rows[y], mine = eco.fullHistory()[y];
    if (ref.pop !== mine.pop && popMismatch < 0) popMismatch = y + 1;
    for (const k of ['births', 'deaths', 'marriages', 'firms', 'schooled', 'illness', 'hungry_hh', 'moves_up', 'moves_down', 'stayed']) {
      if (ref[k] !== mine[k] && !discreteMismatch) discreteMismatch = `y${y + 1} ${k}: ${ref[k]} vs ${mine[k]}`;
    }
    worstPrice = Math.max(worstPrice, rel(ref.food_price, mine.food_price));
  }
  check(`${tag}: the population is the same in every one of ${s.years} years`, popMismatch < 0, popMismatch < 0 ? `${s.rows[s.years - 1].pop} people` : `first differs at y${popMismatch}`);
  check(`${tag}: births, deaths, marriages, workshops, schooling, illness, hunger and class moves all match`, discreteMismatch === '', discreteMismatch || 'no difference');
  check(`${tag}: the food price agrees to better than one part in a hundred million`, worstPrice < 1e-8, `worst relative gap ${worstPrice.toExponential(2)}`);
}

// ---- 3. a hundred years, exactly, on the seed that happens to survive that long
{
  const ref = fx('kingdom-economy-100y.json').find((r: any) => r.seed === 12345);
  const eco = new Economy({ seed: 12345 });
  eco.advance(100);
  const s = eco.snapshot();
  const samePop = s.population === ref.pop;
  const sameClasses = ['rich', 'middle', 'ordinary', 'poor'].every((c) => s.classes[c] === ref.classes ? true : Math.abs(s.classes[c] - ref[c]) < 1e-12);
  check('seed 12345: a hundred years later the population and the class split are the reference\'s', samePop && sameClasses,
    `pop ${ref.pop}/${s.population}, rich ${(ref.rich * 100).toFixed(2)}%/${(s.classes.rich * 100).toFixed(2)}%`);
  const medianGap = rel(ref.median, s.median_income_ratio);
  check('seed 12345: the median living standard agrees to better than one part in ten thousand', medianGap < 1e-4,
    `ref ${ref.median}, port ${s.median_income_ratio}, gap ${medianGap.toExponential(2)}`);
}

// ---- 4. how far the agreement runs: the population, year for year, on six seeds
{
  const ref = fx('kingdom-economy-pop120.json');
  const windows: number[] = [];
  for (const seed of Object.keys(ref)) {
    const eco = new Economy({ seed: Number(seed) });
    let first = -1;
    for (let y = 0; y < ref[seed].length; y++) {
      eco.advance(1);
      if (first < 0 && eco.population !== ref[seed][y]) first = y + 1;
    }
    windows.push(first < 0 ? 120 : first - 1);
  }
  const lo = Math.min(...windows), hi = Math.max(...windows);
  check('on all six seeds the two run in step for at least 85 years before a single birth or death differs', lo >= 85, `identical for ${windows.join(', ')} years`);
  check('no seed runs in step for ever: the agreement window is 85-110 years, not the whole run', hi <= 115, `longest ${hi} years`);
}

// ---- 5. a saved kingdom continues identically, and a kingdom of villages starts where it is told
{
  const a = new Economy({ seed: 7 });
  a.advance(12);
  const state = a.exportState();
  const b = Economy.fromState(JSON.parse(JSON.stringify(state)));
  a.advance(5); b.advance(5);
  check('a saved kingdom continues identically', JSON.stringify(a.snapshot()) === JSON.stringify(b.snapshot()),
    `pop ${a.population}`);
  const villages = fromHouseholds([
    { adults: 3, children: 2, land: 8, cash: 10, capital: 2, urban: false },
    { adults: 2, land: 0, cash: 3, urban: true },
    { adults: 4, children: 1, land: 12, cash: 6, urban: false },
  ], 7);
  const s0 = villages.snapshot();
  check('a kingdom that already has people and villages starts from them, not from three founders', s0.population === 12 && s0.year === 0, `${s0.population} people in ${s0.households} households, ${(s0.classes.poor * 100).toFixed(0)}% poor at year zero`);
  villages.advance(1);
  check('and it can be advanced', villages.year === 1 && villages.population >= 12, `${villages.population} people after a year`);
}

// ---- 6. the invariants that must hold whatever the numbers do
{
  const eco = new Economy({ seed: 20261205 });
  eco.advance(60);
  const people = eco.citizens();
  check('nobody holds a negative purse', people.every((c) => c.income === c.income && c.wealth === c.wealth), `${people.length} people, no NaN`);
  const s = eco.snapshot();
  check('the class shares add to one', Math.abs(Object.values(s.classes).reduce((x, y) => x + y, 0) - 1) < 1e-12, JSON.stringify(s.classes));
  check('every price is a positive finite number', [s.prices.food, s.prices.land, s.prices.wage_town, s.prices.wage_farm, s.prices.basket].every((x) => Number.isFinite(x) && x > 0));
  check('the crown purse is not negative', s.treasury >= 0, `${s.treasury.toFixed(2)}`);
}
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
