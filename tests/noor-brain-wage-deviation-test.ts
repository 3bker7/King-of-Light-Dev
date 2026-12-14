// The one deliberate deviation from the reference: a year with no firms does not end the town wage.
//
// Run: npx tsx tests/noor-brain-wage-deviation-test.ts
import { Economy } from '../src/ai/noor-brain/economy/Economy';

let pass = 0;
let fail = 0;
const check = (n: string, ok: boolean, d = '') => { ok ? pass++ : fail++; console.log(`${ok ? 'PASS' : 'FAIL'} ${n}${d ? ' [' + d + ']' : ''}`); };

const SEED = 20261205;
const YEARS = 120;
// the floor is set to zero here on purpose: at the model's own floor of 0.35 baskets the clamp lifts the wage back up
// and the defect never shows, which is exactly why it went unseen
const run = (guard: boolean) => {
  const eco = new Economy({ seed: SEED, wage_zero_demand_guard: guard, wage_floor_baskets: 0 } as any);
  eco.advance(YEARS);
  return eco.fullHistory() as any[];
};
const wageOf = (row: any): number | undefined => (row.wage_town ?? row.wageTown ?? row.wage) as number | undefined;

const on = run(true);
const off = run(false);

// ── 1. The defect the deviation exists for ─────────────────────────────────────────────────────────────────
{
  const offWages = off.map(wageOf);
  const firstZero = offWages.findIndex((w) => w === 0);
  check('the reference behaviour sets the wage to zero in the run', firstZero >= 0, `year ${firstZero + 1}`);
  const after = offWages.slice(firstZero);
  check('and it never recovers', after.every((w) => w === 0), `zero for ${after.length} years`);
}

// ── 2. With the deviation on, the wage survives ────────────────────────────────────────────────────────────
{
  const onWages = on.map(wageOf);
  check('the fixed behaviour never lets the wage reach zero', onWages.every((w) => (w ?? 0) > 0), `lowest ${Math.min(...onWages.map((w) => w ?? 0)).toFixed(3)}`);
  check('and the wage is still a wage, not a constant', new Set(onWages.map((w) => (w ?? 0).toFixed(4))).size > 1);
}

// ── 3. The deviation is exactly the wage, and starts the year the reference zeroes it ──────────────────────
{
  const offWages = off.map(wageOf);
  const firstZero = offWages.findIndex((w) => w === 0);
  let firstDifferingYear = -1;
  let differingColumns = new Set<string>();
  for (let i = 0; i < Math.min(on.length, off.length); i++) {
    for (const k of Object.keys(off[i])) {
      if (k === 'norms' || k === 'schooling') continue;
      if (JSON.stringify(off[i][k]) !== JSON.stringify(on[i][k])) {
        differingColumns.add(k);
        if (firstDifferingYear < 0) firstDifferingYear = i;
      }
    }
  }
  check('the two runs are identical until the year the reference zeroes the wage', firstDifferingYear === firstZero, `first difference year ${firstDifferingYear + 1}, first zero year ${firstZero + 1}`);
  check('and what differs is the wage and what follows from it', differingColumns.has('wage_town') || differingColumns.has('wageTown'), JSON.stringify([...differingColumns].slice(0, 8)));
  check('nothing differs before that year', firstDifferingYear > 0);
}

console.log(`\n${pass} passed, ${fail} failed`);
if (fail > 0) process.exit(1);
