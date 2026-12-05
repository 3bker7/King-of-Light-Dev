// Two declared modes on one engine: parity (the layer's prices, direct purse writes) and live (the model's prices, the
// gold door with a ledger, an id on every man). This test answers with numbers: that parity is untouched, that the live
// machinery changes no arithmetic by itself, what the price join costs, that no coin moves outside the ledger, and that
// no man's id can slide onto another man.
// Run: npx tsx tests/noor-brain-economy-modes-test.ts
import { readFileSync } from 'node:fs';
import { Economy, fromMen, type StartingPerson } from '../src/ai/noor-brain/economy/Economy';
import { fixedPrices, priceReport } from '../src/ai/noor-brain/economy/EconomyMarket';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const fx = (name: string) => JSON.parse(readFileSync(new URL(`./fixtures/${name}`, import.meta.url), 'utf8'));
const hist = (e: Economy) => JSON.stringify(e.fullHistory());

// ---- 1. parity mode is still the layer, and the live machinery is inert when nothing is asked of it
{
  const ref = fx('kingdom-economy-parity.json').seeds.find((s: any) => s.seed === 7);
  const parity = new Economy({ seed: 7 });
  parity.advance(40);
  let popOk = true;
  for (let y = 0; y < 40; y++) if (parity.fullHistory()[y].pop !== ref.rows[y].pop) popOk = false;
  check('parity mode still reproduces the layer for forty years, after every purse write moved to one door', popOk, `${parity.population} people`);
  check('parity mode declares itself, and keeps no ledger and no movements', parity.mode === 'parity' && parity.movements().length === 0 && parity.status().movements === 0);

  const live = new Economy({ seed: 7 }, undefined, undefined, { mode: 'live' });
  live.advance(40);
  check('live mode with no model prices produces the layer history exactly, so the door and the ledger change no arithmetic', hist(live) === hist(parity), `${live.movements().length} movements waiting to be applied`);
  const r = live.priceReport();
  check('and the price report names every field the model did not give, rather than inventing one', r.missing.length === 5 && r.mapped.length === 0, `missing: ${r.missing.join(', ')}`);
}

// ---- 2. the gold ledger is complete: no coin moves outside it, year after year
{
  const eco = new Economy({ seed: 20261205 }, undefined, undefined, { mode: 'live' });
  let worst = 0, zeroYears = 0, moved = 0;
  const causes = new Set<string>();
  for (let y = 0; y < 40; y++) {
    eco.advance(1);
    const gap = Math.abs(eco.status().goldBalance);
    worst = Math.max(worst, gap);
    if (gap < 1e-9) zeroYears++;
    for (const m of eco.movements()) { moved++; causes.add(m.cause); }
    eco.settleMovements(() => {});
  }
  check('every coin that moved in forty live years is in the ledger: the gap is zero every year', zeroYears === 40, `worst gap ${worst.toExponential(2)} over 40 years`);
  check('the ledger carries real traffic, not an empty book', moved > 1000, `${moved} movements, ${causes.size} kinds: ${[...causes].sort().join(', ')}`);
}

// ---- 3. the price join: what one price system costs
{
  const parity = new Economy({ seed: 20261205 });
  parity.advance(40);
  const p40 = parity.snapshot();
  const flat = new Economy({ seed: 20261205 }, undefined, undefined, { mode: 'live', prices: fixedPrices({ food: 1.0, essentials: 1.2 }) });
  flat.advance(40);
  const f40 = flat.snapshot();
  const pr = flat.priceReport();
  check('the model prices that were given are the ones the economy uses', Math.abs(f40.prices.food - 1.0) < 1e-12, `food ${f40.prices.food}`);
  check('the model basket is the one the economy judges a family by', Math.abs(f40.prices.basket - 1.2) < 1e-12, `basket ${f40.prices.basket}`);
  check('the fields the model did not give fall back to the layer and are named, not hidden', pr.missing.includes('land price') && pr.missing.includes('town wage'), `used instead: ${Object.keys(pr.usedInstead).join(', ')}`);
  console.log(`  live with a flat food price, 40 years: ${f40.population} people vs ${p40.population} in parity; `
    + `poor ${(f40.classes.poor * 100).toFixed(1)}% vs ${(p40.classes.poor * 100).toFixed(1)}%; `
    + `median ${f40.median_income_ratio.toFixed(3)} vs ${p40.median_income_ratio.toFixed(3)}; `
    + `food ${f40.prices.food.toFixed(3)} vs ${p40.prices.food.toFixed(3)}`);
  check('a fixed food price gives a different kingdom from the layer, which is the measured cost of one price system', f40.population !== p40.population || Math.abs(f40.median_income_ratio - p40.median_income_ratio) > 1e-6);
}

// ---- 4. one man, one id: a kingdom handed in as people, with the game's own ids
{
  const people: StartingPerson[] = [];
  for (let h = 0; h < 12; h++) {
    for (let k = 0; k < 5; k++) {
      people.push({
        manId: 1000 + h * 5 + k,
        age: k === 0 ? 34 + h : k === 1 ? 31 + h : 4 + 3 * k,
        sex: k % 2 === 0 ? 'male' : 'female',
        household: h,
        cash: k === 0 ? 6 + h : 0,
        land: k === 0 ? 3 + (h % 4) : 0,
        capital: k === 0 ? (h % 3) : 0,
        urban: h < 4,
        skill: 1.0 + 0.02 * h,
      });
    }
  }
  const eco = fromMen(people, 7, undefined, {}, { mode: 'live' });
  const s0 = eco.snapshot();
  check('a kingdom starts from the people it is handed, not from three founders', s0.population === 60 && s0.year === 0, `${s0.population} people in ${s0.households} households`);
  const t0 = eco.ties().report();
  check('every man handed in is tied to his own id from the first year', t0.tied === 60 && t0.untied === 0 && t0.doubled === 0, JSON.stringify(t0));
  check('a man can be found by his id', eco.ties().indexOf(1059) === 59 && eco.ties().manOf(0) === 1000);

  let dup = 0, newcomers = 0, nextId = 100000;
  for (let y = 0; y < 40; y++) {
    eco.advance(1);
    dup = Math.max(dup, eco.ties().report().doubled);
    newcomers += eco.untied().length;
    eco.adoptAll(() => nextId++);
  }
  check('after forty years and every death, no id is held by two men', dup === 0, `worst ${dup}`);
  check('the economy keeps asking for ids for the people it makes, and the game can give them', newcomers > 0 && eco.ties().report().untied === 0, `${newcomers} newcomers named across forty years, ${eco.status().people} people now`);

  const state = eco.exportState();
  const back = Economy.fromState(JSON.parse(JSON.stringify(state)));
  check('a save carries the ids: a loaded kingdom knows the same men', JSON.stringify(back.ties().report()) === JSON.stringify(eco.ties().report()), JSON.stringify(back.ties().report()));
  back.advance(3);
  eco.advance(3);
  check('and the loaded kingdom continues with the same men in the same places', hist(back) === hist(eco));

  const twice = fromMen([...people.slice(0, 3), people[0]], 7);
  check('a starting list that uses one id for two men is refused, not silently merged', twice.status().people === 3 && twice.status().doubled === 0, `${twice.status().people} people kept`);
}

// ---- 5. the invariants that must hold in live mode too
{
  const eco = new Economy({ seed: 42 }, undefined, undefined, { mode: 'live', prices: fixedPrices({ food: 1.05, essentials: 1.25, wageTown: 0.95, wageFarm: 0.75 }) });
  eco.advance(60);
  const s = eco.snapshot();
  const people = eco.citizens();
  check('live mode holds the same invariants: no NaN, shares add to one, positive prices', people.every((c) => Number.isFinite(c.wealth)) && Math.abs(Object.values(s.classes).reduce((x, y) => x + y, 0) - 1) < 1e-12 && s.prices.food > 0, `${s.population} people`);
  const pr = priceReport({ food: 1, land: 2, wageTown: 3, wageFarm: 4, essentials: 5 });
  check('a full set of model prices is reported as fully mapped', pr.mapped.length === 5 && pr.missing.length === 0);
}
console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
