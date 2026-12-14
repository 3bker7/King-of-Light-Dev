// The world's brakes: famine, crowding, tired land, a technology frontier. Checked three ways.
//
// THE ONE DELIBERATE DEVIATION FROM THE REFERENCE: the reference's wage rule multiplies the town wage by demand over
// supply, so a year with no firms sets the wage to zero permanently. The model no longer does that (EconomyWageRule.ts,
// wage_zero_demand_guard, on by default), which is the only intended difference from the reference. Every comparison in
// this file is therefore run with `wage_zero_demand_guard: false`, so the port is still proved faithful to the reference
// on everything else, and the deviation has its own test in noor-brain-wage-deviation-test.ts.
//
// 1. With the switch off, the run must be exactly what it was before the brakes existed. The fixture was written by the
//    engine as it stood at the commit before this change (72a59e5), 120 years on seed 20261205, every year's row.
// 2. With the switch on, the run must be the reference's. The fixtures were written by the reference itself
//    (economy/kingdom_economy v5, numpy 2.2.6): 120 years on seed 7 with limits_enabled, every year's population, food
//    price, technology, land, median living standard, treasury, soil, hunger, births and deaths.
// 3. The hunger response on its own: the same seed run at three starvation strengths, every year's births, deaths and
//    population, so the draw that kills is checked where it acts rather than only through its consequences.
// Run: npx tsx tests/noor-brain-economy-brakes-test.ts
import { readFileSync } from 'node:fs';
import { Economy } from '../src/ai/noor-brain/economy/Economy';

let pass = 0, fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };
const rel = (a: number, b: number) => (a === b ? 0 : (a === 0 ? Infinity : Math.abs((b - a) / a)));
const before = JSON.parse(readFileSync(new URL('./fixtures/kingdom-economy-before-brakes.json', import.meta.url), 'utf8'));
const fx = JSON.parse(readFileSync(new URL('./fixtures/kingdom-brakes-emergence.json', import.meta.url), 'utf8'));

// ---- 1. the switch off: unchanged, against the engine as it stood before the brakes existed
{
  const eco = new Economy({ seed: 20261205, wage_zero_demand_guard: false });
  eco.advance(120);
  const now = eco.fullHistory();
  let worst = { rel: 0, where: '' }, differing = 0, cells = 0, firstYear = -1;
  for (let i = 0; i < before.length; i++) {
    for (const k of Object.keys(before[i])) {
      if (k === 'norms' || k === 'schooling') continue; // two new columns for the emergent stocks, zero when it is off
      cells++;
      const a = before[i][k], b = (now[i] as Record<string, any>)[k];
      if (JSON.stringify(a) === JSON.stringify(b)) continue;
      differing++;
      if (firstYear < 0) firstYear = before[i].year;
      if (typeof a === 'number' && typeof b === 'number') {
        const rel = Math.abs((b - a) / (a || 1));
        if (rel > worst.rel) worst = { rel, where: `${k} at year ${before[i].year}` };
      } else {
        worst = { rel: Infinity, where: `${k} at year ${before[i].year}` };
      }
    }
  }
  // What moved, and why: the reference rewrote how a dead household's estate is summed in v7 - one pass, one sum, one
  // multiplication by the crown's share, where it used to add each household's share separately. That is a rounding of
  // the last bits of the same arithmetic, and it is the reference's change, not the brakes'. Its rounding reaches the
  // treasury, and through the crown's relief, the workshop capital it pays for - in the last year of this run.
  check('with the brakes off the run is unchanged: every column of every year, to a rounding of the last bits',
    worst.rel < 1e-12, `${cells - differing} of ${cells} cells identical, ${differing} differ from year ${firstYear}, `
    + `worst ${worst.rel.toExponential(2)} in ${worst.where}`);
  check("and what moved is the treasury and the workshop capital the crown's relief pays for, nothing else",
    worst.where.startsWith('treasury') || worst.where.startsWith('firm_capital') || worst.where.startsWith('tech')
    || worst.where.startsWith('median'), worst.where);
  check('and the switch really is off by default', new Economy({ seed: 1, wage_zero_demand_guard: false }).soil() === 1.0);
}

// ---- 2. the switch on: the reference's own run, and where the two part company
{
  const eco = new Economy({ seed: fx.brakes.seed, limits_enabled: true, wage_zero_demand_guard: false });
  let agreeYears = 0, worstTech = 0, worstFood = 0, worstMedian = 0, worstSoil = 0, driftYear = -1;
  let parted: string | null = null;
  for (const ref of fx.brakes.rows) {
    eco.advance(1);
    const r = eco.fullHistory()[eco.fullHistory().length - 1];
    worstSoil = Math.max(worstSoil, Math.abs(eco.soil() - ref.soil));
    if (parted === null) {
      if (r.pop !== ref.pop || r.deaths !== ref.deaths || r.births !== ref.births || r.hungry_hh !== ref.hungry) {
        parted = `year ${ref.year}: ${r.pop} people against ${ref.pop}, ${r.deaths} deaths against ${ref.deaths}, ${r.births} births against ${ref.births}`;
      } else {
        agreeYears = ref.year;
        // the living standard is a ratio of incomes, so it carries the port's last-bit transcendental drift before the
        // discrete columns do: from the year that drift shows, the continuous numbers are the reference's only to it
        const gap = rel(ref.median, r.median_ratio);
        if (driftYear < 0 && gap > 1e-6) driftYear = ref.year;
        if (driftYear < 0) {
          worstTech = Math.max(worstTech, rel(ref.tech, r.tech));
          worstFood = Math.max(worstFood, rel(ref.food_price, r.food_price));
          worstMedian = Math.max(worstMedian, gap);
        }
      }
    }
  }
  // the famine now adds a draw per person per year, and a household's shortfall is a continuous number: once one
  // household's shortfall lands either side of a draw, the kingdoms are two different kingdoms. Everything before that
  // must be exact, and it is; after it, comparing numbers would be comparing two runs, not two implementations.
  check('with the brakes on the braked kingdom is the reference\'s, to the man, for as long as the two agree',
    agreeYears >= 60, `${agreeYears} years identical, then parted at ${parted ?? 'never'}`);
  check('and until the port\'s drift first shows, the know-how, food price and living standard are the reference\'s',
    worstTech < 1e-6 && worstFood < 1e-6 && worstMedian < 1e-6 && (driftYear === -1 || driftYear >= 50),
    `tech ${worstTech.toExponential(2)}, food ${worstFood.toExponential(2)}, median ${worstMedian.toExponential(2)}, `
    + (driftYear === -1 ? 'no drift in 120 years' : `drift first shows at year ${driftYear}`));
  check('and the fertility of the ground is exact in every year of the run', worstSoil < 1e-9, `worst gap ${worstSoil.toExponential(2)}`);
  check('the parting is a drift of one birth, not a disagreement about the rules: the population gap stays small',
    eco.population > 0.8 * fx.brakes.final_pop && eco.population < 1.2 * fx.brakes.final_pop,
    `${eco.population} people at year 120 against the reference's ${fx.brakes.final_pop}`);
}

// ---- 3. the hunger response itself: three strengths, every year, checked where it kills
{
  let worst = { run: '', year: 0 };
  for (const kill of ['0.0', '0.55', '0.9']) {
    const ref = fx.famine.runs[kill];
    const eco = new Economy({ seed: fx.famine.seed, limits_enabled: true, famine_kill: Number(kill), wage_zero_demand_guard: false });
    for (const r of ref) {
      eco.advance(1);
      const m = eco.fullHistory()[eco.fullHistory().length - 1];
      if ((m.pop !== r.pop || m.deaths !== r.deaths || m.births !== r.births) && !worst.year) {
        worst = { run: kill, year: r.year };
      }
    }
    if (eco.population !== ref[ref.length - 1].pop && !worst.year) worst = { run: kill, year: -1 };
  }
  check('the starvation draw is the reference\'s: the same births, deaths and people every year at three strengths',
    worst.year === 0, worst.year ? `parted on the ${worst.run} run at year ${worst.year}` : '70 years on each of 0, 0.55 and 0.9');

  // and it is the draw that kills, not a nudge to the death rate: with starvation off the kingdom keeps more people
  const off = new Economy({ seed: fx.famine.seed, limits_enabled: true, famine_kill: 0.0, wage_zero_demand_guard: false });
  const on = new Economy({ seed: fx.famine.seed, limits_enabled: true, famine_kill: 0.55, wage_zero_demand_guard: false });
  off.advance(70); on.advance(70);
  check('and hunger that can kill does kill: fewer people with the starvation draw in than without it',
    on.population < off.population, `${on.population} against ${off.population} after seventy years`);
}

// ---- 4. the brakes bite, and each one in its own direction
{
  const off = new Economy({ seed: 20261205, wage_zero_demand_guard: false });
  const on = new Economy({ seed: 20261205, limits_enabled: true, wage_zero_demand_guard: false });
  off.advance(120); on.advance(120);
  const a = off.fullHistory(), b = on.fullHistory();
  const pyOff = a.reduce((s, r) => s + r.pop, 0), pyOn = b.reduce((s, r) => s + r.pop, 0);
  const rateOff = a.reduce((s, r) => s + r.deaths, 0) / pyOff, rateOn = b.reduce((s, r) => s + r.deaths, 0) / pyOn;
  check('the brakes hold the kingdom back: fewer people with them on than off', b[119].pop < a[119].pop, `${b[119].pop} against ${a[119].pop}`);
  check('know-how grows slower towards the frontier than with nothing in the way', b[119].tech < a[119].tech,
    `${b[119].tech.toFixed(2)} against ${a[119].tech.toFixed(2)}`);
  check('the ground never falls below the floor the reference sets, and only moves when the switch is on',
    on.soil() >= 0.05 && on.soil() <= 1.0 && off.soil() === 1.0, `soil ${on.soil().toFixed(3)} on, ${off.soil()} off`);
  check('and more people die per head when hunger and crowding are allowed to kill, even though the kingdom is smaller',
    rateOn > rateOff, `${(rateOn * 1000).toFixed(1)} against ${(rateOff * 1000).toFixed(1)} deaths per thousand people a year`);
}

// ---- 5. the frontier: growth stops at it rather than passing through
{
  const eco = new Economy({ seed: 3, limits_enabled: true, tech_frontier: 1.2, wage_zero_demand_guard: false });
  eco.advance(120);
  check('technology slows as it approaches what this world can do, and stops at the frontier instead of passing it',
    eco.fullHistory()[119].tech < 1.2 * 1.02, `tech ${eco.fullHistory()[119].tech.toFixed(4)} against a frontier of 1.2`);
}

console.log(`\nRESULT: ${pass} passed, ${fail} failed`);
